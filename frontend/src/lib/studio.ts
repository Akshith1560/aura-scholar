export type Source = {
  number: number;
  source_id: string;
  page: number;
  excerpt: string;
};
export type Message = { role: string; content: string; citations: Source[] };
export type Thread = {
  id: string;
  exam_id: string;
  title: string;
  mode: string;
};
export type Job = {
  has_candidates: boolean;
  id: string;
  source_id: string;
  filename: string;
  status: string;
  exam_id: string;
  error?: string;
};
export class SessionExpired extends Error {}

export function client(api: string) {
  const base = api.replace(/\/$/, "") + "/api/v1";
  let refresh: Promise<Response> | undefined;
  return async function request(
    path: string,
    data?: object,
    signal?: AbortSignal,
  ) {
    const send = () =>
      fetch(base + path, {
        credentials: "include",
        cache: "no-store",
        signal,
        ...(data
          ? {
              method: "POST",
              ...(data instanceof FormData
                ? { body: data }
                : {
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(data),
                  }),
            }
          : {}),
      });
    let r = await send();
    if (
      r.status === 401 &&
      (!path.startsWith("/auth/") || path === "/auth/me")
    ) {
      refresh ??= fetch(base + "/auth/refresh", {
        credentials: "include",
        method: "POST",
      }).finally(() => {
        refresh = undefined;
      });
      const renewal = await refresh;
      if (renewal.ok) r = await send();
      else if (renewal.status !== 401) {
        throw Error("Unable to verify your session. Please reconnect.");
      }
    }
    if (!r.ok) {
      const error = await r.json().catch(() => ({}));
      if (path === "/auth/me" && r.status === 401) {
        throw new SessionExpired("Sign in to study");
      }
      throw Error(
        typeof error.detail === "string"
          ? error.detail
          : "Request failed (" + r.status + "). Check your input.",
      );
    }
    return r;
  };
}

export async function readReply(
  stream: ReadableStream<Uint8Array>,
  show: (m: Message) => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let rest = "",
    content = "";
  let citations: Source[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done)
        throw Error("The connection closed before the reply was saved.");
      rest = (rest + decoder.decode(value, { stream: true })).replaceAll(
        "\r\n",
        "\n",
      );
      let end = rest.indexOf("\n\n");
      while (end >= 0) {
        const lines = rest.slice(0, end).split("\n");
        rest = rest.slice(end + 2);
        const type = lines
          .find((l) => l.startsWith("event:"))
          ?.slice(6)
          .trim();
        const line = lines.find((l) => l.startsWith("data:"));
        if (line) {
          const data = JSON.parse(line.slice(5));
          if (type === "context") citations = data.citations ?? [];
          if (type === "error") throw Error(data.message);
          if (type === "delta") {
            content += data.text;
            show({ role: "assistant", content, citations });
          }
          if (type === "done") return { role: "assistant", content, citations };
        }
        end = rest.indexOf("\n\n");
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
