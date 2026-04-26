-- Create Langfuse database
CREATE DATABASE langfuse;
GRANT ALL PRIVILEGES ON DATABASE langfuse TO acelerator;

-- The main 'acelerator' database is created by POSTGRES_DB env var
-- Add additional databases here as services are added:
-- CREATE DATABASE backend_db;
-- GRANT ALL PRIVILEGES ON DATABASE backend_db TO acelerator;
