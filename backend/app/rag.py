
import os
import json
import re
import math
import hashlib
import httpx
import fitz
import chromadb

from collections import defaultdict

from .config import settings


# ============================================================
# LIGHTWEIGHT EMBEDDINGS AND VECTOR DATABASE
# ============================================================

EMBEDDING_DIMENSIONS = 384


def _collection():
    """
    Create or retrieve a ChromaDB collection.

    A new collection name is used because the old collection
    contains SentenceTransformer embeddings. Mixing different
    embedding formats would produce incorrect search results.
    """
    client = chromadb.PersistentClient(
        path=settings.chroma_dir
    )

    return client.get_or_create_collection(
        "brochures_lightweight",
        metadata={"hnsw:space": "cosine"}
    )


def _embed(texts):
    """
    Generate lightweight deterministic text embeddings.

    Uses hashed words and adjacent word pairs.
    Does not require PyTorch, CUDA or downloaded models.
    """

    embeddings = []

    for text in texts:

        tokens = re.findall(
            r"[a-z0-9]+",
            str(text).lower()
        )

        features = tokens + [
            tokens[i] + "_" + tokens[i + 1]
            for i in range(len(tokens) - 1)
        ]

        vector = [0.0] * EMBEDDING_DIMENSIONS

        for feature in features:

            digest = hashlib.blake2b(
                feature.encode("utf-8"),
                digest_size=8
            ).digest()

            number = int.from_bytes(
                digest,
                "big"
            )

            index = number % EMBEDDING_DIMENSIONS

            sign = (
                1.0
                if (number >> 8) & 1
                else -1.0
            )

            vector[index] += sign

        magnitude = math.sqrt(
            sum(value * value for value in vector)
        )

        if magnitude > 0:
            vector = [
                value / magnitude
                for value in vector
            ]

        embeddings.append(vector)

    return embeddings


# ============================================================
# TEXT PROCESSING
# ============================================================

def chunk_text(text: str, size=900, overlap=150):

    paragraphs = [
        p.strip()
        for p in re.split(
            r"\n\s*\n|\n(?=[A-Z0-9][^\n]{0,60}\n)",
            text
        )
        if p.strip()
    ]

    chunks = []
    current = ""

    for paragraph in paragraphs:

        if len(paragraph) <= size:

            if not current:
                current = paragraph

            elif len(current) + len(paragraph) + 1 <= size:
                current += "\n" + paragraph

            else:
                chunks.append(current)

                current = (
                    current[-overlap:] + "\n" + paragraph
                    if len(current) > overlap
                    else paragraph
                )

        else:

            if current:
                chunks.append(current)
                current = ""

            start = 0

            while start < len(paragraph):

                end = start + size
                chunk = paragraph[start:end]

                if len(chunk.strip()) > 40:
                    chunks.append(chunk)

                start += size - overlap

    if current:
        chunks.append(current)

    return [
        chunk for chunk in chunks
        if len(chunk.strip()) > 40
    ]


def normalise(value):

    return " ".join(
        re.findall(
            r"[a-z0-9]+",
            str(value).lower()
        )
    )


# ============================================================
# PDF INGESTION
# ============================================================

def ingest_pdf(
    doc_id: int,
    user_id: int,
    filename: str,
    path: str
) -> int:

    ids = []
    documents = []
    metadata = []

    if not os.path.exists(path):
        raise FileNotFoundError(
            f"Uploaded PDF not found: {path}"
        )

    with fitz.open(path) as pdf:

        for page_number, page in enumerate(pdf, start=1):

            page_text = page.get_text("text")

            for index, chunk in enumerate(
                chunk_text(page_text)
            ):

                ids.append(
                    f"{doc_id}-{page_number}-{index}"
                )

                documents.append(chunk)

                metadata.append({
                    "doc_id": int(doc_id),
                    "user_id": int(user_id),
                    "filename": filename,
                    "page": int(page_number)
                })

    if not documents:
        raise ValueError(
            "No extractable text found. "
            "The PDF may contain scanned images."
        )

    collection = _collection()

    # Remove previously indexed chunks for this document.
    collection.delete(
        where={"doc_id": int(doc_id)}
    )

    # Index in small batches to limit memory usage.
    batch_size = 32

    for start in range(0, len(documents), batch_size):

        end = start + batch_size

        batch = documents[start:end]

        collection.upsert(
            ids=ids[start:end],
            documents=batch,
            metadatas=metadata[start:end],
            embeddings=_embed(batch)
        )

    return len(documents)


def delete_doc_vectors(doc_id: int):

    _collection().delete(
        where={"doc_id": int(doc_id)}
    )


# ============================================================
# VEHICLE IDENTIFICATION
# ============================================================

KNOWN_VEHICLES = [
    "grand i10 nios",
    "i10 nios",
    "grand i10",
    "alcazar",
    "creta",
    "i20",
    "aura",
    "venue",
    "verna",
    "exter",
    "tucson"
]


def find_vehicle_mentions(query):

    normalized_query = normalise(query)

    found = []

    for vehicle in KNOWN_VEHICLES:

        if vehicle in normalized_query:
            found.append(vehicle)

    return list(dict.fromkeys(found))


# ============================================================
# VEHICLE DOCUMENT MATCHING
# ============================================================

def _vehicle_terms(vehicle):

    ignored = {
        "hyundai",
        "the",
        "new",
        "car",
        "vehicle",
        "model"
    }

    return [
        term
        for term in normalise(vehicle).split()
        if term not in ignored
    ]


def _find_vehicle_documents(
    vehicle,
    documents,
    metadatas
):

    terms = _vehicle_terms(vehicle)

    if not terms:
        return set()

    filename_matches = set()
    content_matches = set()

    for text, metadata in zip(documents, metadatas):

        doc_id = metadata.get("doc_id")

        filename = normalise(
            metadata.get("filename", "")
        )

        filename_tokens = set(filename.split())

        content_tokens = set(
            normalise(text or "").split()
        )

        if all(
            term in filename_tokens
            for term in terms
        ):
            filename_matches.add(doc_id)

        if all(
            term in content_tokens
            for term in terms
        ):
            content_matches.add(doc_id)

    if filename_matches:
        return filename_matches

    return content_matches


# ============================================================
# MULTI-DOCUMENT RETRIEVAL
# ============================================================

def retrieve(
    user_id: int,
    query: str,
    k=8
):

    collection = _collection()

    total = collection.count()

    if total == 0:
        return []

    query_variants = [query]

    vehicles = find_vehicle_mentions(query)

    for vehicle in vehicles:

        query_variants.append(
            f"{vehicle} engine specifications "
            "safety comfort technology features performance"
        )

    query_variants.append(
        query + " engine safety comfort technology specifications"
    )

    query_variants = list(
        dict.fromkeys(query_variants)
    )

    results_by_id = {}

    search_count = min(
        total,
        max(k * 3, 12)
    )

    for search_query in query_variants:

        response = collection.query(
            query_embeddings=_embed([search_query]),
            n_results=search_count,
            where={"user_id": int(user_id)},
            include=[
                "documents",
                "metadatas",
                "distances"
            ]
        )

        ids = response.get("ids", [[]])[0]
        documents = response.get("documents", [[]])[0]
        metadatas = response.get("metadatas", [[]])[0]
        distances = response.get("distances", [[]])[0]

        for index, document_id in enumerate(ids):

            metadata = metadatas[index] or {}

            item = {
                "id": document_id,
                "text": documents[index],
                **metadata,
                "distance": distances[index]
            }

            previous = results_by_id.get(document_id)

            if (
                previous is None
                or item["distance"] < previous["distance"]
            ):
                results_by_id[document_id] = item

    results = sorted(
        results_by_id.values(),
        key=lambda item: item["distance"]
    )

    # Diversify results across uploaded brochures.
    selected = []
    filename_counts = defaultdict(int)

    filenames = {
        item.get(
            "filename",
            "Uploaded brochure"
        )
        for item in results
    }

    document_count = max(
        1,
        len(filenames)
    )

    max_per_document = max(
        2,
        (k + document_count - 1) // document_count
    )

    for item in results:

        filename = item.get(
            "filename",
            "Uploaded brochure"
        )

        if filename_counts[filename] >= max_per_document:
            continue

        selected.append(item)

        filename_counts[filename] += 1

        if len(selected) >= k:
            break

    return selected


# ============================================================
# GROQ AI GENERATION
# ============================================================

def generate(
    prompt: str,
    system: str
) -> str:

    api_key = os.getenv(
        "GROQ_API_KEY",
        ""
    ).strip()

    model = os.getenv(
        "GROQ_MODEL",
        "openai/gpt-oss-20b"
    ).strip()

    if not api_key:
        raise RuntimeError(
            "GROQ_API_KEY is not configured."
        )

    url = (
        "https://api.groq.com/openai/v1/"
        "chat/completions"
    )

    body = {
        "model": model,
        "messages": [
            {
                "role": "system",
                "content": system
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        "temperature": 0.1,
        "max_completion_tokens": 2048
    }

    response = httpx.post(
        url,
        json=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        },
        timeout=90
    )

    if response.status_code >= 400:

        raise RuntimeError(
            f"Groq API error ({response.status_code}): "
            f"{response.text[:1000]}"
        )

    data = response.json()

    choices = data.get("choices", [])

    if not choices:
        raise RuntimeError(
            "Groq returned no answer."
        )

    answer = choices[0].get(
        "message",
        {}
    ).get("content", "")

    if (
        not isinstance(answer, str)
        or not answer.strip()
    ):
        raise RuntimeError(
            "Groq returned an empty response."
        )

    return answer.strip()


# ============================================================
# CHAT ANSWERING
# ============================================================

SYSTEM = """
You are Hyundai Automotive AI Assistant.

You act as a professional automotive consultant.

STRICT RULES:

1. Answer using ONLY the supplied brochure excerpts.
2. Never invent vehicle specifications, prices, features,
   engine figures, mileage or safety information.
3. Never use general knowledge to fill missing brochure data.
4. If information is missing, explicitly say:
   "Not found in the uploaded brochures."
5. Distinguish between different Hyundai models and variants.
6. Do not attribute one vehicle's specifications to another.
7. Use clear headings and structured tables when appropriate.
8. Include source filename and page number for factual claims.
9. Do not cite a document unless its excerpt supports the claim.
10. Do not treat generic brochure disclaimers as specifications.
11. If retrieved passages are insufficient, explain the limitation.
12. Never invent source filenames or page numbers.
"""


def answer(
    user_id: int,
    question: str,
    history: list[dict]
):

    hits = retrieve(
        user_id,
        question,
        k=12
    )

    if not hits:

        return (
            "I couldn't find matching information in your "
            "uploaded Hyundai brochures. Please upload and "
            "process the relevant brochure first."
        ), []

    vehicles = find_vehicle_mentions(question)

    missing_vehicles = []

    if vehicles:

        collection = _collection()

        all_data = collection.get(
            where={"user_id": int(user_id)},
            include=[
                "documents",
                "metadatas"
            ]
        )

        all_documents = all_data.get("documents") or []
        all_metadatas = all_data.get("metadatas") or []

        available_doc_ids = set()

        for vehicle in vehicles:

            matching_ids = _find_vehicle_documents(
                vehicle,
                all_documents,
                all_metadatas
            )

            if matching_ids:
                available_doc_ids.update(matching_ids)
            else:
                missing_vehicles.append(vehicle)

        hits = [
            hit for hit in hits
            if hit.get("doc_id") in available_doc_ids
        ]

        if not hits:

            if missing_vehicles:

                return (
                    "Not found in the uploaded brochures.\n\n"
                    "No processed brochure was found for: "
                    + ", ".join(missing_vehicles)
                    + ". I cannot provide verified specifications "
                    "or features without the relevant brochure."
                ), []

            return (
                "I couldn't find relevant information for "
                "the requested vehicle in the uploaded brochures."
            ), []

    # Build source-grounded context.
    context_parts = []
    sources = []

    for hit in hits:

        filename = hit.get(
            "filename",
            "Uploaded brochure"
        )

        page = hit.get("page", "?")

        context_parts.append(
            f"""
SOURCE: {filename}
PAGE: {page}

BROCHURE CONTENT:
{hit.get('text', '')}
"""
        )

        source = {
            "filename": filename,
            "page": page
        }

        if source not in sources:
            sources.append(source)

    context = "\n\n".join(context_parts)

    recent_history = history[-6:]

    history_text = "\n".join(
        f"{item.get('role', 'user')}: "
        f"{item.get('content', '')[:1500]}"
        for item in recent_history
    )

    prompt = f"""
CONVERSATION HISTORY:

{history_text}

CURRENT USER QUESTION:

{question}

VEHICLES MENTIONED:

{", ".join(vehicles) if vehicles else "No specific vehicle identified"}

VEHICLES WITHOUT MATCHING BROCHURES:

{", ".join(missing_vehicles) if missing_vehicles else "None"}

RETRIEVED HYUNDAI BROCHURE EXCERPTS:

{context}

INSTRUCTIONS:

1. Answer the current question using only the retrieved excerpts.
2. Never invent specifications or features.
3. Do not use another vehicle's brochure to answer
   a question about a missing vehicle.
4. If a vehicle has no matching brochure, say:
   "Not found in the uploaded brochures."
5. If the question compares vehicles and one brochure
   is missing, explain which vehicle has available evidence.
6. Do not treat missing information as a negative specification.
7. Cite factual claims using:
   (Source: filename.pdf, page X)
8. Only cite sources that support the specific claim.
9. Use concise headings, bullet points and tables when useful.
10. Do not create empty source columns or fabricate references.

Provide a clear, professional answer.
"""

    response = generate(
        prompt,
        SYSTEM
    )

    return response, sources


# ============================================================
# COMPARISON CATEGORIES
# ============================================================

CATEGORIES = [
    (
        "Engine and transmission",
        [
            "engine", "powertrain", "displacement",
            "cylinder", "torque", "bhp", "ps", "kw",
            "transmission", "gearbox", "petrol",
            "diesel", "turbo", "manual", "automatic",
            "amt", "dct"
        ]
    ),
    (
        "Mileage and fuel efficiency",
        [
            "mileage", "fuel efficiency", "kmpl",
            "km/l", "fuel economy", "cng", "range"
        ]
    ),
    (
        "Safety",
        [
            "airbag", "abs", "esc", "safety",
            "seat belt", "seatbelt", "tpms",
            "parking sensor", "camera", "hill start",
            "brake", "adas"
        ]
    ),
    (
        "Dimensions and space",
        [
            "length", "width", "height", "wheelbase",
            "ground clearance", "boot space", "luggage",
            "dimensions", "turning radius", "seating"
        ]
    ),
    (
        "Comfort and technology",
        [
            "air conditioner", "rear ac", "ac vent",
            "wireless charger", "touchscreen",
            "infotainment", "seats", "sunroof",
            "speaker", "climate control", "bluetooth",
            "android auto", "apple carplay", "ventilated"
        ]
    ),
    (
        "Exterior and design",
        [
            "headlamp", "alloy", "grille", "tail lamp",
            "roof rail", "exterior", "daytime running",
            "bumper", "chrome", "design"
        ]
    ),
    (
        "Price",
        [
            "price", "ex-showroom", "ex showroom",
            "rupees", "starting price"
        ]
    )
]


# ============================================================
# COMPARISON EVIDENCE EXTRACTION
# ============================================================

def _extract_category_evidence(
    vehicle_documents,
    vehicle_metadatas,
    keywords
):

    ranked = []

    for text, metadata in zip(
        vehicle_documents,
        vehicle_metadatas
    ):

        text = text or ""

        normalized_text = normalise(text)

        score = sum(
            1
            for keyword in keywords
            if normalise(keyword) in normalized_text
        )

        if score == 0:
            continue

        ranked.append({
            "score": score,
            "text": text[:1800],
            "filename": metadata.get(
                "filename",
                "Uploaded brochure"
            ),
            "page": metadata.get("page", "?")
        })

    ranked.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return ranked[:4]


def _fallback_evidence(evidence):

    if not evidence:
        return "Not stated in uploaded brochure."

    lines = []

    for item in evidence:

        text = " ".join(
            item["text"].split()
        )

        lines.append(
            f"{text[:450]} "
            f"(Source: {item['filename']}, "
            f"page {item['page']})"
        )

    return "\n\n".join(lines)


# ============================================================
# VEHICLE COMPARISON
# ============================================================

def compare(
    user_id: int,
    a: str,
    b: str
):

    if normalise(a) == normalise(b):

        raise ValueError(
            "Please enter two different vehicle names."
        )

    collection = _collection()

    data = collection.get(
        where={"user_id": int(user_id)},
        include=[
            "documents",
            "metadatas"
        ]
    )

    all_texts = data.get("documents") or []
    all_metadata = data.get("metadatas") or []

    if not all_texts:

        return {
            "rows": [],
            "summary": (
                "No processed brochure information was found. "
                "Upload and process the relevant Hyundai brochures."
            )
        }

    doc_ids_a = _find_vehicle_documents(
        a,
        all_texts,
        all_metadata
    )

    doc_ids_b = _find_vehicle_documents(
        b,
        all_texts,
        all_metadata
    )

    def select_vehicle_data(doc_ids):

        selected_texts = []
        selected_metadata = []

        for text, metadata in zip(
            all_texts,
            all_metadata
        ):

            if metadata.get("doc_id") in doc_ids:

                selected_texts.append(text or "")
                selected_metadata.append(metadata)

        return selected_texts, selected_metadata

    texts_a, metadata_a = select_vehicle_data(doc_ids_a)

    texts_b, metadata_b = select_vehicle_data(doc_ids_b)

    rows = []
    comparison_context = []

    for category, keywords in CATEGORIES:

        evidence_a = _extract_category_evidence(
            texts_a,
            metadata_a,
            keywords
        )

        evidence_b = _extract_category_evidence(
            texts_b,
            metadata_b,
            keywords
        )

        value_a = _fallback_evidence(evidence_a)
        value_b = _fallback_evidence(evidence_b)

        sources_a = [
            {
                "filename": item["filename"],
                "page": item["page"]
            }
            for item in evidence_a
        ]

        sources_b = [
            {
                "filename": item["filename"],
                "page": item["page"]
            }
            for item in evidence_b
        ]

        rows.append({
            "attribute": category,
            "a": value_a,
            "b": value_b,
            "sources_a": sources_a,
            "sources_b": sources_b
        })

        comparison_context.append(
            f"""
CATEGORY: {category}

VEHICLE A: {a}

{value_a}

VEHICLE B: {b}

{value_b}
"""
        )

    # Generate comparison only when both brochures exist.
    if doc_ids_a and doc_ids_b:

        system = """
You are a professional Hyundai automotive comparison assistant.

Use ONLY the supplied brochure evidence.

Never invent specifications, features, prices or performance data.

Do not assume a missing feature is absent from the vehicle.

When information is unavailable, write:
"Not stated in uploaded brochure."

Preserve source citations and distinguish the two vehicles.

Return ONLY valid JSON with this structure:

{
  "Engine and transmission": {
    "a": "evidence-based answer",
    "b": "evidence-based answer"
  }
}

Use the exact category names supplied.
"""

        prompt = f"""
Compare these two Hyundai vehicles:

Vehicle A: {a}
Vehicle B: {b}

Use the following brochure evidence:

{chr(10).join(comparison_context)}

Rules:
- Do not invent missing data.
- Do not mix specifications between vehicles.
- Retain filename and page citations.
- Clearly distinguish missing information.
- Return a JSON object with every comparison category.
"""

        try:

            generated = generate(
                prompt,
                system
            )

            cleaned = re.sub(
                r"^```(?:json)?\s*|\s*```$",
                "",
                generated.strip(),
                flags=re.IGNORECASE
            )

            result = json.loads(cleaned)

            if isinstance(result, dict):

                for row in rows:

                    generated_row = result.get(
                        row["attribute"],
                        {}
                    )

                    if isinstance(generated_row, dict):

                        value_a = generated_row.get("a")
                        value_b = generated_row.get("b")

                        if (
                            isinstance(value_a, str)
                            and value_a.strip()
                        ):
                            row["a"] = value_a

                        if (
                            isinstance(value_b, str)
                            and value_b.strip()
                        ):
                            row["b"] = value_b

        except Exception:
            # Keep original brochure evidence if AI
            # generation or JSON parsing fails.
            pass

    missing = []

    if not doc_ids_a:
        missing.append(a)

    if not doc_ids_b:
        missing.append(b)

    if missing:

        summary = (
            "This comparison is incomplete. No matching "
            "processed brochure was identified for: "
            + ", ".join(missing)
            + ". Upload and process the corresponding "
            "vehicle brochure before comparing."
        )

    else:

        summary = (
            "This comparison uses information retrieved "
            "from the uploaded vehicle brochures. "
            "Source references are provided for available "
            "information. Missing specifications are not guessed."
        )

    return {
        "rows": rows,
        "summary": summary
    }
