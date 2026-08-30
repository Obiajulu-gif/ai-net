INSERT OR IGNORE INTO payments (taskId, nodeId, balanceId, status, amountStroops, txHash)
VALUES
  ('seed-task-research', 'seed-node-1', 'balance-seed-1', 'locked', '25000000', NULL),
  ('seed-task-risk', 'seed-node-2', 'balance-seed-2', 'released', '17500000', 'seed-tx-risk');
