# EuroPass Idiomas

Plataforma educacional SaaS para preparacao linguistica pratica voltada a quem vai morar, trabalhar ou estudar na Europa (Ingles e Portugues Europeu), com aulas individuais de 50 minutos, motor de avaliacao de pronuncia em dupla camada e deploy otimizado para VPS Hostinger (4GB a 8GB RAM).

## Estrutura do Projeto

- `backend/` — Java 17 + Spring Boot 3.2, Spring Security (JWT), Spring Data JPA, Flyway DDL (PostgreSQL 16 + `TIMESTAMPTZ`), integracao Azure Pronunciation Assessment e S3-compatible storage (Cloudflare R2 / MinIO).
- `frontend/` — Angular Standalone Components, TypeScript, Tailwind CSS, Web Speech API + Levenshtein (Camada A), MediaRecorder (Camada B), Role-Play Guiado, Regionalismos, Decodificacao de Documentos Oficiais e Deck SM-2.
- `docker-compose.yml` — Orquestracao pronta para VPS com limites de memoria e Nginx reverso.

## Credenciais Iniciais (Criadas no Primeiro Boot)

- **Professora:** `professora@europassidiomas.eu` / `prof1234`
- **Aluno:** `aluno@europassidiomas.eu` / `aluno123`

## Execucao com Docker (Producao / Hostinger VPS)

```bash
cp .env.example .env
docker compose up --build -d
```

## Execucao Local (Desenvolvimento)

### Backend
```bash
cd backend
mvn spring-boot:run
```

### Frontend
```bash
cd frontend
npm install
npm start
```
