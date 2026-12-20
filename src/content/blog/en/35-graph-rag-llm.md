---
title: "How GraphRAG Connects Evidence Across Documents"
description: "A supplier lookup illustrates multi-hop retrieval in Cypher, the limits of stored relationships, and the cost of keeping a graph current."
pubDate: 2026-07-02
updatedDate: 2026-10-19
tldr:
  - "Explicit graph relationships can help multi-hop search, but deterministic traversal does not guarantee accurate source facts."
  - "Benchmark simpler hybrid retrieval and query decomposition before adding graph extraction and maintenance."
audience:
  - "Engineers and product teams interested in AI Engineering, implementation patterns, and technical trade-offs."
  - "Readers tracing contracts, products, and ownership across documents."
category: "AI Engineering"
tags: ["RAG","Knowledge Graph","Enterprise AI","AI"]
cluster: "enterprise-rag"
clusterRole: "support"
clusterOrder: 4
kind: "article"
showToc: true
image: "/blog/35-graph-rag-llm/title_image.webp"
---

A user asks: "Which products owned by this supplier's parent company are covered by the same contract?" A retriever that selects five semantically similar chunks might find the supplier but miss ownership and product relationships scattered across documents.

In her [QCon AI talk on GraphRAG](https://www.infoq.com/presentations/graph-rag-llm/), Cassie Shum discusses how to organize enterprise data so a model can connect scattered evidence. A graph records ownership as a relationship you can query directly. To know whether it still holds, you need to check the source.

> **Huahua in one sentence**
>
> GraphRAG is useful when the answer lives in relationships. First establish that relationship retrieval is the bottleneck, then decide whether graph construction is worth the cost.

## 1. What retrieval problem are we solving?

| Question type | Risk with small top-k retrieval | Extra structure a graph may provide |
| --- | --- | --- |
| Global synthesis | Miss themes distributed throughout the corpus | Communities, hierarchical indexes, summaries |
| Multi-hop relations | A→B and B→C live in separate sources | Explicit entity and edge paths |
| Evidence tracing | Unclear which passage supports a relation | Source IDs and versions attached to nodes and edges |

Hierarchical search, splitting a question into smaller queries, reranking results, and citing specific passages may also solve these problems. Building a graph adds the cost of extracting and maintaining relationships.

## 2. Two different graph retrieval patterns

Two common GraphRAG designs answer different questions.

1. **Local relationship traversal:** Query a modeled graph to follow company, product, or contract relations across hops.
2. **Community-based global synthesis:** Cluster entities and relations, summarize communities, and answer broader corpus-wide questions. Microsoft's GraphRAG is a well-known implementation of this direction.

The first emphasizes explicit relational constraints; the second emphasizes synthesis across a corpus. Their indexes, operating costs, and evaluation objectives differ. They should not be presented as one measured improvement.

## 3. Cypher: deterministic traversal is not factual certainty

The following is **an illustrative graph query**, assuming the database already has valid `SUBSIDIARY_OF` and `OWNS_PRODUCT` relationships:

```cypher
MATCH (supplier:Company {name: 'Acme Corp'})
      -[:SUBSIDIARY_OF]->(parent:Company)
MATCH (parent)-[:OWNS_PRODUCT]->(product:Product)
RETURN parent.name AS ParentCompany,
       collect(DISTINCT product.name) AS Products
```

This query answers only part of the opening question. It lists the parent company's products. To learn which ones the contract covers, we still need to check its terms and effective dates. Even the product list raises questions.

- Whether `Acme Corp` was resolved to the correct legal entity.
- Whether the ownership relationship is still effective.
- Whether `OWNS_PRODUCT` came from verified records, old documents, or a guessed extraction.
- Whether missing edges caused an incomplete product list.

A query can return the same answer every time and still refer to the wrong company.

## 4. What it takes to maintain a graph

Turning documents into a usable graph requires several distinct controls:

1. **Source ingestion and authorization:** Preserve document IDs, versions, effective dates, and ACLs.
2. **Entity extraction:** Identify organizations, products, contracts, and conditions with evidence spans.
3. **Entity resolution:** Reconcile aliases and prevent false merges of different entities with the same name.
4. **Relation validation:** Attach edge types, source evidence, time boundaries, confidence signals, and review status.
5. **Indexing and retrieval:** Choose local traversal, hybrid retrieval, community summaries, or a combination.
6. **Change and deletion:** Update affected nodes, edges, and caches when a source is withdrawn, revoked, or superseded.

LLMs can propose entities and relations; they do not automatically produce an authoritative knowledge graph. High-impact edges benefit from sampled human review, rule checks, and verifiable provenance.

### What does meaningful provenance look like?

Store fields such as `source_document_id`, `source_span`, `source_version`, `valid_from`, and `valid_to` at the relation level where appropriate. A consequential answer should link its claims back to **actual source passages**.

A `confidence_score` tells you how certain the extractor was about a relationship. Auditability still requires identity, access control, approved edits, and query traces.

## 5. Decide with a controlled benchmark

Before investing in graph construction, compare these approaches on **the same frozen task set**:

| Candidate | Key hypothesis | Extra cost |
| --- | --- | --- |
| Hybrid RAG + reranker | Is ordinary retrieval sufficient to find all evidence? | Indexing, ranking, labeling |
| Hybrid + query decomposition | Are failures caused by an unsplit multi-hop question? | Additional queries and synthesis latency |
| GraphRAG | Does explicit modeling produce a material improvement? | Ontology, extraction, resolution, freshness, graph serving |

Include cases with same-name companies, two/three-hop questions, historical ownership, conflicting sources, no answer, denied access, and corpus-wide summaries. Track **answer correctness, citation coverage, relation precision, permission leaks, P95 latency, and update cost**, not just a compelling graph visualization.

### A subtle example of graph drift

A historical source states "A used to be owned by B." If the extraction process records `SUBSIDIARY_OF` without dates, the query can treat a former owner as the current one. Store the period of ownership and apply it when querying.

## 6. When is a graph worth building?

If hybrid search already finds the relevant contracts and product records, keep it. If the same questions repeatedly trip over ownership links, themes across documents, or effective dates, try building a graph from a small sample. Count how many answers improve, then measure how many records need updating when a contract changes. Both figures matter when deciding whether to maintain the graph.

## Sources and further reading

- [Cassie Shum at QCon AI: Graph RAG: Building Smarter Retrieval Workflows](https://www.infoq.com/presentations/graph-rag-llm/): enterprise knowledge graph and data-foundation context.
- [Microsoft GraphRAG](https://github.com/microsoft/graphrag): a reference implementation for community-based global retrieval.
- [Enterprise RAG guide](/en/blog/65-enterprise-rag-guide/): retrieval, authorization, and evaluation.
- [Open Knowledge Format](/en/blog/24-open-knowledge-format/): portable knowledge and provenance.
- [PixelRAG](/en/blog/23-pixelrag/): visual structure is a different retrieval problem.
