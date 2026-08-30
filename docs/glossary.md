# ai-net Glossary and Domain Dictionary

This dictionary defines protocol terms that must be used consistently across contracts, backend APIs, frontend copy, and operator documentation.

## Core Actors

| Term | Definition | Avoid |
| --- | --- | --- |
| Submitter | Wallet or service account that creates a task and authorizes payment for assigned work. | user, buyer, creator |
| Agent | Registered automation service that can accept assigned work, produce outputs, and update task status. | bot, worker, node |
| Coordinator | Backend service that validates task requests, selects agents, dispatches work, and reconciles results. | orchestrator when referring to this concrete service |
| Node operator | Person or organization running agent infrastructure. | validator unless referring to Stellar consensus |

## Task Lifecycle

| Term | Definition |
| --- | --- |
| Task | A unit of work submitted to the network, identified by a deterministic task id. |
| Prompt hash | Hash commitment to the prompt or task input used for integrity checks without storing the full prompt on-chain. |
| Compressed DAG | Compact task execution graph that describes required agent steps and dependencies. |
| Pending | Task metadata is stored, but assigned agents have not started execution. |
| Running | At least one assigned agent has accepted work and execution is in progress. |
| Completed | Required outputs have been produced and accepted by the coordinator. |
| Failed | Execution stopped because validation, agent execution, payment, or dependency checks failed. |

## Payments and Storage

| Term | Definition |
| --- | --- |
| Escrow | Locked payment balance associated with a task and released only after the expected lifecycle condition is met. |
| Balance id | Stellar balance identifier used by payment reconciliation records. |
| TTL | Ledger-based retention window for on-chain task metadata. |
| TTL renewal | Explicit extension of persistent storage lifetime before the entry becomes eligible for archival. |

## Events

| Term | Definition |
| --- | --- |
| Lifecycle event | On-chain event emitted when a task is created or changes status. Consumers should use it for indexing task state transitions. |
| Metadata event | On-chain event emitted with storage-focused metadata such as prompt hash and expiry. |
| Dependency probe | Health check that verifies an external dependency required to execute tasks. |

## Naming Rules

- Use `task_id` for the on-chain task identifier and `taskId` in TypeScript APIs.
- Use `submitter` for the wallet that creates a task.
- Use `assigned_agents` on-chain and `assignedAgents` in TypeScript.
- Use `status` only for the task lifecycle enum values: `pending`, `running`, `completed`, and `failed`.
- Use `expires_at` on-chain and `expiresAt` in TypeScript for metadata retention expiry.
