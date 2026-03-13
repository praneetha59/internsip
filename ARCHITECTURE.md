# Architecture Explanations

This document answers the specific questions outlined in the project requirements.

### 1. How would you scale this to 100k users?

To handle 100k users we would need to scale both the database and the compute layers:

*   **Database Migration**: The current local `SQLite` database must be migrated to a distributed relational database like **PostgreSQL** (e.g., AWS RDS or Google Cloud SQL) with read replicas.
*   **Horizontal Compute Scaling**: The stateless `Express.js` backend can be scaled horizontally behind a Load Balancer (e.g., AWS ALB, Nginx). We can orchestrate containers using Kubernetes (EKS/GKE) which handles auto-scaling based on CPU/Memory usage.
*   **Asynchronous LLM Processing**: LLM calls are time-consuming and can cause bottlenecks. We could change the `POST /api/journal/analyze` endpoint to use a message broker (e.g., RabbitMQ, Redis Pub/Sub, or AWS SQS). The user submits text, the backend puts it on a queue and returns a `202 Accepted` or `jobId`, and an asynchronous worker processes the LLM call. The frontend can use WebSockets or polling to get the result.

### 2. How would you reduce LLM cost?

LLM token costs can scale linearly with usage. To mitigate this:

*   **Caching**: We implemented a local database cache (see Question 3) that skips the LLM call entirely if identical text has already been processed. 
*   **Prompt Optimization**: We restrict the output schema and prompt size. By using `@google/genai` with `responseSchema`, we prevent the LLM from generating unnecessarily long conversational fluff, minimizing output tokens.
*   **Model Selection**: We purposefully utilize lightweight models (e.g., `gemini-2.5-flash` instead of `gemini-2.5-pro` or `gpt-4o`) because extraction tasks don't require heavy reasoning power.
*   **Batching**: If we modify the pipeline to be asynchronous, we could potentially batch multiple short user entries into a single LLM request if the model context window allows it.

### 3. How would you cache repeated analysis?

I have implemented an exact-match caching mechanism in this project.
**Strategy Overview (`backend/llm.js`):**

1.  Before calling the LLM, the backend takes the user's journal `text` and computes a **SHA-256 hash**.
2.  We query the `analysis_cache` table using this `textHash`. 
3.  **Cache Hit**: We immediately construct the JSON response from the database and skip the API completely.
4.  **Cache Miss**: We call the Google GenAI SDK. Once a response is generated, we insert the results (emotion, summary, keywords) keyed by the `textHash` into the `analysis_cache` table asynchronously so it doesn’t block the user's immediate response. 
5.  *Scale-up improvement:* For a production environment, this SQLite cache would be replaced by an in-memory datastore like **Redis** with a Least-Recently-Used (LRU) eviction policy so the cache doesn’t grow infinitely.

### 4. How would you protect sensitive journal data?

Journal entries are highly sensitive PII (Personally Identifiable Information).

*   **At-Rest Encryption**: The database volumes should be encrypted at rest (e.g., AWS EBS encryption, or PostgreSQL TDE). Alternatively, application-level encryption can be used where the `text` column is encrypted using AES-256 before being stored in the database, and only the backend holds the decryption key.
*   **In-Transit Encryption**: Strict enforcement of HTTPS/TLS 1.2+ for all data traveling between the client, backend, and the LLM provider.
*   **LLM Data Privacy**: Many free-tier public LLMs train on user data. In production, we must explicitly opt-out of data sharing or use an enterprise LLM agreement (like Google Cloud Vertex AI or Azure OpenAI) where data retention for training is strictly prohibited.
*   **Sanitization / PII Masking**: Before sending the journal text to the LLM, we should scrub obvious PII (e.g., names, locations, phone numbers) using an open-source library (like Microsoft Presidio) to ensure explicit identifiers never leave our trusted network.
