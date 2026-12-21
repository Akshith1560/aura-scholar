from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.ingestion import embed
from app.models import DocumentChunk as Chunk
from app.models import DocumentSource as Source


def fuse(*lists) -> list:
    scores = {}
    for items in lists:
        for rank, uid in enumerate(items, 1):
            scores[uid] = scores.get(uid, 0) + 1 / (60 + rank)
    return sorted(scores, key=lambda uid: (-scores[uid], str(uid)))


async def search(db: AsyncSession, user: UUID, exam: UUID, q: str) -> list[dict]:
    base = (
        select(Chunk)
        .join(Source)
        .where(Source.user_id == user, Source.exam_id == exam, Source.status == "ready")
    )
    ts = func.websearch_to_tsquery("english", q)
    lexical = list(
        await db.scalars(
            base.where(Chunk.search_tsv.op("@@")(ts))
            .order_by(func.ts_rank_cd(Chunk.search_tsv, ts).desc(), Chunk.id)
            .limit(30)
        )
    )
    dense = []
    vector = (await embed([q], query=True))[0]
    if vector is not None:
        dense = list(
            await db.scalars(
                base.where(Chunk.embedding.is_not(None))
                .order_by(Chunk.embedding.cosine_distance(vector))
                .limit(30)
            )
        )
    by_id = {c.id: c for c in lexical + dense}
    ids = fuse([c.id for c in lexical], [c.id for c in dense])
    return [
        {
            "source_id": by_id[i].source_id,
            "page": by_id[i].page_number,
            "text": by_id[i].content,
        }
        for i in ids[:8]
    ]
