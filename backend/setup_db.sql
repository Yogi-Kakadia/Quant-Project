-- PostgreSQL setup script for PCA-DE Lab
-- Run as superuser: psql -U postgres -f setup_db.sql

CREATE DATABASE pca_de_db;
CREATE USER pca_de_user WITH PASSWORD 'pca_de_password';
GRANT ALL PRIVILEGES ON DATABASE pca_de_db TO pca_de_user;

-- Connect to the new database
\c pca_de_db

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO pca_de_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO pca_de_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO pca_de_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO pca_de_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO pca_de_user;

\echo 'Database pca_de_db created successfully.'
\echo 'Update backend/.env with: DB_USER=pca_de_user DB_PASSWORD=pca_de_password'
