summary : 29/52 was failed and #13 passed on the same commit 

Evidence : the per-Node table, every failure in the test tep , 52 cancelled ad error signatures you saw you know
Root cause : 1. No readiness Checks , 2. fail-fast , 3.shared schema and Redis keyspace , 4.FLUSHALL 
fix : the changes in each of the four files. 
results : before vs after 
decision : kept parallelism , no retires and kept Node 18.
