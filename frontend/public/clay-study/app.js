"use strict";
(() => {
    const QS = [
        {
            q: "Which CPU scheduling strategy prevents starvation using aging?",
            opts: ["FIFO", "Priority Queue", "LIFO", "Random"],
            ans: 1,
        },
        {
            q: "What does FSRS track alongside Stability (S)?",
            opts: ["Bitrate", "Difficulty (D)", "Cache TTL", "Shard ID"],
            ans: 1,
        },
        {
            q: "Which HTTP code signals a rate-limit backoff?",
            opts: ["401", "404", "429", "502"],
            ans: 2,
        },
    ];
    let idx = 0, score = 0, answered = false;
    const qStep = document.getElementById("qStep");
    const qScore = document.getElementById("qScore");
    const qText = document.getElementById("qText");
    const qOptions = document.getElementById("qOptions");
    const qFeedback = document.getElementById("qFeedback");
    const nextQ = document.getElementById("nextQ");
    const meterFill = document.getElementById("meterFill");
    const pctTxt = document.getElementById("pctTxt");
    function render() {
        answered = false;
        const item = QS[idx];
        qStep.textContent = `Q ${idx + 1} / ${QS.length}`;
        qScore.textContent = `Score: ${score}`;
        qText.textContent = item.q;
        qFeedback.textContent = "";
        nextQ.hidden = true;
        qOptions.innerHTML = "";
        item.opts.forEach((txt, i) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "q-opt";
            b.textContent = txt;
            b.addEventListener("click", () => pick(i, b));
            qOptions.appendChild(b);
        });
    }
    function pick(i, btn) {
        if (answered)
            return;
        answered = true;
        const right = QS[idx].ans;
        const btns = [...qOptions.children];
        btns[right].classList.add("right");
        if (i === right) {
            score += 1;
            qFeedback.textContent = "Nice! Memory stability boosted.";
        }
        else {
            btn.classList.add("wrong");
            qFeedback.textContent = `Reviewing — correct answer: ${QS[idx].opts[right]}`;
        }
        qScore.textContent = `Score: ${score}`;
        const pct = Math.min(100, 68 + score * 10);
        meterFill.style.width = `${pct}%`;
        pctTxt.textContent = `${pct}%`;
        nextQ.textContent = idx < QS.length - 1 ? "Next card →" : "Restart deck ↻";
        nextQ.hidden = false;
    }
    nextQ.addEventListener("click", () => {
        if (idx < QS.length - 1)
            idx += 1;
        else {
            idx = 0;
            score = 0;
        }
        render();
    });
    document.getElementById("jumpQuiz").addEventListener("click", () => {
        document
            .getElementById("quizPhone")
            .scrollIntoView({ behavior: "smooth", block: "center" });
        qOptions.querySelector("button")?.focus();
    });
    render();
})();
