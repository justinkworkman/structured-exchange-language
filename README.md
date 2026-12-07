# SXL — Structured Exchange Language

**Beyond JSON. Built for an intelligent world.**

SXL is a proposed AI-native, human-readable structured exchange language designed for communication between humans, artificial intelligence agents, applications, and distributed systems.

SXL aims to unify data, types, relationships, intent, constraints, and state changes within a single, deterministic exchange format.

> JSON describes data. SXL aims to describe data, meaning, and intent.

## Project Status

**Early-stage research and development.**

SXL is currently an experimental language specification. Syntax, semantics, and implementation details are subject to change.

All examples in this document are illustrative proposals.

## Why SXL?

JSON has become the universal language of software interoperability. Its simplicity and widespread adoption have made it indispensable.

However, modern computing introduces requirements that JSON was not originally designed to address:

- AI-native communication
- Token-efficient data representation
- Explicit data types and schemas
- Semantic relationships
- Declarative intent
- Incremental state synchronization
- Execution constraints
- Data provenance
- Deterministic validation

SXL explores what structured communication could look like if it were designed from the ground up for an increasingly intelligent and interconnected computing environment.

## Design Principles

SXL is guided by the following principles:

1. **Human-readable** — Easy to read, write, and understand without specialized tooling.
2. **Machine-deterministic** — Unambiguous grammar and predictable interpretation.
3. **AI-native** — Efficient for language models to consume, generate, and reason about.
4. **Strongly typed** — Native support for explicit data types and validation.
5. **Semantically expressive** — Capable of representing relationships, references, and meaning.
6. **State-aware** — Support for incremental changes rather than unnecessary full-state transmission.
7. **Intent-capable** — Declarative representation of requested operations and constraints.
8. **Interoperable** — Designed to coexist with existing formats, APIs, and infrastructure.
9. **Secure by design** — Clear separation between data, requested actions, and execution authority.
10. **Open** — Developed as a publicly accessible specification independent of any single vendor or platform.

## Example: Structured Data

Traditional JSON:

```json
{
  "customers": [
    {
      "id": 101,
      "name": "John Smith",
      "status": "active",
      "balance": 1250,
      "currency": "USD"
    },
    {
      "id": 102,
      "name": "Jane Doe",
      "status": "active",
      "balance": 750,
      "currency": "USD"
    }
  ]
}
```

Proposed SXL:

```text
@customers[id:int, name:str, status:str, balance:USD]

101 | John Smith | active | 1250
102 | Jane Doe   | active | 750
```

SXL aims to eliminate unnecessary repetition while preserving structure and meaning.

## Example: Native Types

```text
@customer
  id: 101
  name: "John Smith"
  created: 2026-12-07T09:00:00Z
  balance: 1250 USD
  active: true
  location: geo(36.0626, -94.1574)
```

Potential native types include:

- Strings
- Integers
- Decimals
- Booleans
- Null values
- Dates and timestamps
- Durations
- Currency
- Measurements
- Geographic coordinates
- Identifiers
- References
- Enumerations
- Collections

## Example: Relationships

```text
@customer:101
  name: "John Smith"
  organization: ref(org:42)

@org:42
  name: "Example Corporation"
  industry: manufacturing
```

Relationships are represented explicitly rather than relying exclusively on application-specific conventions.

## Example: State Changes

```text
@entity order:582
@version 7 -> 8

~ status: shipped
+ tracking: "123456789"
- estimated_ship_date
```

Instead of retransmitting an entire object, SXL could communicate only the changes necessary to synchronize state.

| Operator | Meaning |
|---|---|
| `+` | Add |
| `~` | Modify |
| `-` | Remove |

Version-aware updates could support conflict detection, synchronization, and auditing.

## Example: Declarative Intent

```text
@request
  intent: find_customers
  source: crm
  where:
    status = active
    balance > 1000 USD
  return: id, name, balance
  limit: 10

@constraints
  access: read_only
  timeout: 5s
  max_cost: 0.01 USD
```

SXL aims to provide a standardized way to communicate what a system is being asked to accomplish, along with the boundaries within which it should operate.

An SXL request does not inherently authorize or execute an operation. Authorization and execution remain the responsibility of the receiving system.

## Conceptual Architecture

```mermaid
flowchart TD
    H[Humans] --> SXL
    AI[AI Agents] --> SXL
    A[Applications] --> SXL

    subgraph SXL[Structured Exchange Language]
        D[Data]
        T[Types]
        R[Relationships]
        I[Intent]
        C[Constraints]
        S[State Changes]
    end

    SXL --> V[Parser and Validator]
    V --> G[Authorization and Execution Boundary]
    G --> API[APIs]
    G --> DB[Databases]
    G --> SYS[Software Systems]
```

## Comparison With Existing Technologies

SXL is not intended to dismiss or immediately replace existing standards. It seeks to explore the intersection of their respective capabilities.

| Technology | Primary Strength |
|---|---|
| JSON | Universal interoperability |
| YAML | Human readability |
| TOML | Configuration |
| XML | Structured document representation |
| Protocol Buffers | Typed, efficient serialization |
| MessagePack | Compact binary serialization |
| CBOR | Extensible binary representation |
| JSON-LD | Semantic relationships |
| TOON | AI token efficiency |
| GraphQL | Declarative data retrieval |
| SXL | Unified structured exchange — proposed |

## Design Objectives

The following objectives will guide the development and evaluation of SXL.

| Objective | Target |
|---|---|
| Token efficiency | Meaningful reductions compared to equivalent JSON |
| Parsing | Deterministic and unambiguous |
| Type safety | Native type declarations and validation |
| Human readability | Minimal syntactic overhead |
| AI reliability | Consistent generation and interpretation |
| Interoperability | Lossless conversion of JSON-compatible data |
| State synchronization | Native differential updates |
| Streaming | Incremental parsing support |
| Security | Explicit execution boundaries |
| Extensibility | Controlled, versioned extensions |
| Portability | Language and platform independence |

These are research objectives, not established performance claims.

## Potential Use Cases

- AI agent communication
- Large language model context optimization
- API request and response payloads
- Application configuration
- Event-driven architectures
- Webhook payloads
- Database synchronization
- Distributed state management
- Workflow automation
- Infrastructure declarations
- Semantic data exchange
- Machine-to-machine communication
- Auditable agent operations

## Proposed Repository Structure

```text
sxl/
├── README.md
├── LICENSE
├── CONTRIBUTING.md
├── CHANGELOG.md
├── spec/
│   ├── overview.md
│   ├── grammar.md
│   ├── types.md
│   ├── semantics.md
│   ├── references.md
│   ├── state.md
│   ├── intent.md
│   └── security.md
├── packages/
│   ├── parser/
│   ├── serializer/
│   ├── validator/
│   ├── converter/
│   └── cli/
├── examples/
├── benchmarks/
├── tests/
│   └── conformance/
└── docs/
```

## Development Roadmap

### Phase 0 — Research and Design

- [ ] Establish language design principles
- [ ] Research existing serialization formats and protocols
- [ ] Define core requirements
- [ ] Establish non-goals
- [ ] Evaluate candidate syntax
- [ ] Define benchmarking methodology

### Phase 1 — Core Language

- [ ] Publish initial language specification
- [ ] Define formal grammar
- [ ] Define primitive and composite types
- [ ] Define escaping and encoding rules
- [ ] Establish canonical representation
- [ ] Define error handling
- [ ] Create conformance test fixtures

### Phase 2 — Reference Implementation

- [ ] Build a TypeScript reference parser
- [ ] Build a serializer
- [ ] Implement type validation
- [ ] Implement JSON-to-SXL conversion
- [ ] Implement SXL-to-JSON conversion
- [ ] Develop command-line tooling

### Phase 3 — Evaluation

- [ ] Benchmark token consumption
- [ ] Benchmark parsing performance
- [ ] Benchmark payload sizes
- [ ] Evaluate LLM generation accuracy
- [ ] Evaluate malformed input handling
- [ ] Compare against established alternatives
- [ ] Publish reproducible benchmark results

### Phase 4 — Extended Capabilities

- [ ] Entity references and relationships
- [ ] Schema declarations
- [ ] Differential state updates
- [ ] Version-aware synchronization
- [ ] Streaming support
- [ ] Declarative intent
- [ ] Execution constraints
- [ ] Provenance and integrity mechanisms

### Phase 5 — Ecosystem

- [ ] Developer documentation
- [ ] Interactive playground
- [ ] Editor extensions
- [ ] SDKs for additional languages
- [ ] API middleware
- [ ] AI agent integrations
- [ ] Specification governance
- [ ] Stable specification release

## Non-Goals

SXL is not intended to be:

- A general-purpose programming language
- A replacement for database engines
- An autonomous execution engine
- A substitute for authentication or authorization
- A proprietary AI communication standard
- A format optimized exclusively for language models
- A forced replacement for existing JSON infrastructure

Complexity must justify its inclusion in the specification.

## Security

SXL documents should be treated as untrusted input.

Implementations must maintain a strict separation between parsing, validation, authorization, and execution.

The presence of an instruction, constraint, or permission declaration within an SXL document must never be interpreted as proof of authorization.

Security considerations will include:

- Resource exhaustion
- Malicious input
- Reference resolution
- Instruction injection
- Unauthorized state changes
- Replay attacks
- Schema validation
- Canonicalization
- Execution isolation

## Contributing

SXL is an exploratory project.

Contributions are welcome in the areas of language design, formal grammar, serialization, distributed systems, AI communication, security, and developer tooling.

Proposed features should demonstrate a measurable advantage over existing approaches without introducing unnecessary complexity.

Open an issue to discuss ideas, identify limitations, or propose changes to the specification.

## License

License to be determined.

## Vision

The future of computing will involve increasingly frequent communication between humans, intelligent agents, and conventional software.

The languages used to exchange information should evolve alongside that future.

SXL asks a fundamental question:

**If we were designing structured communication for an intelligent world from scratch, what would it look like?**

---

**SXL — Structured Exchange Language**

*Less repetition. More meaning.*
