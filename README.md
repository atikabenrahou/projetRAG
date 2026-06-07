# NotebookLM-like Research Assistant

Assistant de recherche local, inspiré de NotebookLM, construit avec une pile technique simple et entièrement exécutable en local.

L’objectif est de permettre à un étudiant de déposer ses cours, PDF, DOCX ou textes, de les indexer dans un moteur vectoriel local, puis de poser des questions et d’obtenir des réponses avec citations de sources.

## Ce que fait le projet

Ce projet couvre tout le cycle RAG, de A à Z:

1. Importer des documents depuis le navigateur.
2. Parser les fichiers pour extraire le texte.
3. Découper le texte en morceaux cohérents.
4. Créer des embeddings avec Ollama.
5. Stocker les vecteurs dans un moteur local.
6. Retrouver les passages pertinents par recherche sémantique.
7. Générer une réponse avec un modèle local Ollama.
8. Afficher la réponse avec les citations dans une interface HTML et CSS.

## Stack technique

- Backend: Node.js + Express.js
- Framework RAG: LangChain.js
- LLM: Ollama local
- Modèle de chat: llama3.2 ou mistral
- Modèle d’embedding: nomic-embed-text
- Vector store: ChromaDB local via Docker
- Frontend: HTML, CSS et JavaScript natif
- Parsing de fichiers: pdf-parse et mammoth

## Architecture globale

```mermaid
flowchart LR
    A[Utilisateur] --> B[Frontend HTML/CSS/JS]
    B --> C[POST /api/upload]
    B --> D[POST /api/query]
    B --> E[GET /api/sources]

    C --> F[Parser PDF DOCX TXT MD]
    F --> G[Chunking]
    G --> H[Embeddings Ollama]
    H --> I[(ChromaDB local)]

    D --> J[Retriever]
    J --> I
    J --> K[Construction du contexte]
    K --> L[ChatOllama]
    L --> M[Réponse avec citations]

    E --> N[Inventaire local des fichiers]
```

## Organisation du projet

```text
projet-ati/
├── backend/
│   ├── src/
│   │   ├── config.js
│   │   ├── server.js
│   │   ├── routes/
│   │   │   ├── upload.js
│   │   │   ├── query.js
│   │   │   └── sources.js
│   │   ├── ingestion/
│   │   │   ├── parser.js
│   │   │   ├── chunker.js
│   │   │   └── embedder.js
│   │   ├── rag/
│   │   │   ├── chain.js
│   │   │   ├── retriever.js
│   │   │   └── prompts.js
│   │   └── utils/
│   │       └── logger.js
│   ├── .env
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── data/
├── vectorstore/
└── README.md
```

## Principe de fonctionnement

### 1. Ingestion

Quand tu envoies un document, le backend suit cette chaîne:

1. Le fichier arrive via `POST /api/upload`.
2. Le serveur le sauvegarde temporairement.
3. Le parseur extrait le texte.
4. Le chunker découpe ce texte en segments.
5. Ollama génère les embeddings.
6. Les vecteurs sont stockés dans ChromaDB.
7. Le fichier est enregistré dans l’inventaire local des sources.

### 2. Recherche

Quand tu poses une question:

1. Le frontend envoie la question à `POST /api/query`.
2. Le retriever cherche les morceaux les plus proches dans le vector store.
3. Le backend reconstruit un contexte avec tags de citation.
4. Le LLM répond uniquement à partir de ce contexte.
5. La réponse est renvoyée avec les sources associées.

### 3. Affichage

Le frontend affiche:

- la liste des documents importés,
- la réponse générée,
- les citations récupérées,
- l’état de connexion du backend.

## Fonctionnalités

- Upload de fichiers PDF, DOCX, TXT et MD
- Indexation locale sans API cloud
- Réponses avec citations de type source et chunk
- Interface légère sans framework frontend
- REST API simple à tester avec curl ou Postman
- Architecture modulaire facile à maintenir

## Prérequis

Avant de lancer le projet, il faut avoir:

- Node.js 18 ou plus
- Ollama installé et actif
- Les modèles Ollama téléchargés
- Docker installé si tu utilises ChromaDB en conteneur

## Installation de Ollama

Si Ollama est déjà installé, vérifie qu’il répond:

```bash
ollama list
```

Télécharge les modèles nécessaires:

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

Si tu préfères `mistral`, tu peux l’utiliser à la place de `llama3.2` en modifiant `LLM_MODEL` dans le fichier `.env`.

## Installation du projet

Depuis la racine du projet:

```bash
cd backend
npm install
```

Puis crée le fichier d’environnement:

```bash
cp .env.example .env
```

Sur Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

## Fichier `.env`

Exemple de configuration:

```env
PORT=3000
OLLAMA_BASE_URL=http://127.0.0.1:11434
LLM_MODEL=llama3.2
OLLAMA_EMBED_MODEL=nomic-embed-text
CHROMA_URL=http://127.0.0.1:8000
CHROMA_COLLECTION=research_assistant
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
RETRIEVER_K=4
```

### Rôle de chaque variable

- `PORT`: port du backend Express
- `OLLAMA_BASE_URL`: adresse locale d’Ollama
- `LLM_MODEL`: modèle utilisé pour générer les réponses
- `OLLAMA_EMBED_MODEL`: modèle utilisé pour les embeddings
- `CHROMA_URL`: adresse du serveur ChromaDB
- `CHROMA_COLLECTION`: nom de la collection vectorielle
- `CHUNK_SIZE`: taille des morceaux de texte
- `CHUNK_OVERLAP`: chevauchement entre les morceaux
- `RETRIEVER_K`: nombre de passages récupérés pour chaque question

## Démarrage du projet

### 1. Démarrer Ollama

Ollama doit déjà être lancé sur le port 11434. Si le port est déjà occupé, ne relance pas `ollama serve`.

### 2. Démarrer ChromaDB

```bash
docker run -d --name chromadb -p 8000:8000 chromadb/chroma
```

Si le conteneur existe déjà:

```bash
docker start chromadb
```

### 3. Lancer le backend

Depuis le dossier backend:

```bash
npm run dev
```

ou

```bash
npm start
```

Le serveur démarre sur:

```text
http://localhost:3000
```

### 4. Ouvrir le frontend

Le frontend est servi par le backend.

Ouvre simplement:

```text
http://localhost:3000
```

Le projet fonctionne aussi si tu ouvres `frontend/index.html`, mais dans ce cas il faut que le frontend appelle bien l’API backend sur `http://localhost:3000`.

## Endpoints REST

### `GET /api/health`

Renvoie l’état du serveur et la configuration active.

### `POST /api/upload`

Upload multipart avec le champ `file`.

Exemple avec curl:

```bash
curl -F "file=@mon-cours.pdf" http://localhost:3000/api/upload
```

### `POST /api/query`

Corps JSON:

```json
{
    "question": "Quelle est la définition de ... ?"
}
```

Exemple avec curl:

```bash
curl -X POST http://localhost:3000/api/query \
    -H "Content-Type: application/json" \
    -d "{\"question\":\"Explique le chapitre 2\"}"
```

### `GET /api/sources`

Liste tous les documents déjà importés.

## Format des citations

Les réponses utilisent un marquage de source interne de type:

- `[S1]`
- `[S2]`
- `[S3]`

Le backend associe chaque tag à un document et à un chunk de contexte.

Exemple attendu:

```text
La notion principale est ... [S1]
Le second point important est ... [S2]
```

## Explication des modules backend

### `backend/src/server.js`

Point d’entrée Express. Il:

- configure les middlewares,
- sert le frontend statique,
- monte les routes API,
- expose la santé du serveur.

### `backend/src/routes/upload.js`

Route d’import de documents. Elle gère:

- le stockage temporaire du fichier,
- le parsing du texte,
- le chunking,
- l’embedding,
- l’enregistrement dans le moteur vectoriel.

### `backend/src/routes/query.js`

Route de question/réponse. Elle récupère le contexte pertinent, appelle le modèle Ollama, puis renvoie la réponse.

### `backend/src/routes/sources.js`

Route qui liste les fichiers importés.

### `backend/src/ingestion/parser.js`

Module de parsing des fichiers:

- PDF via `pdf-parse`
- DOCX via `mammoth`
- TXT et MD via lecture directe

### `backend/src/ingestion/chunker.js`

Découpe le texte en morceaux plus petits pour améliorer la recherche sémantique.

### `backend/src/ingestion/embedder.js`

Crée les embeddings avec Ollama et les stocke dans ChromaDB.

### `backend/src/rag/chain.js`

Construit le pipeline RAG:

- récupération des passages,
- formatage du contexte,
- génération de la réponse,
- retour des sources.

## Flux complet de traitement

```text
Fichier importé
    -> sauvegarde locale
    -> lecture du contenu
    -> découpage en chunks
    -> embeddings
    -> stockage vectoriel
    -> question utilisateur
    -> recherche sémantique
    -> génération de réponse
    -> affichage avec citations
```

## Résolution des erreurs fréquentes

### 1. Erreur: `Failed to fetch`

Causes possibles:

- le backend n’est pas démarré,
- l’API ne répond pas sur `http://localhost:3000`,
- le frontend appelle la mauvaise URL,
- le serveur a crashé à cause d’une dépendance cassée.

Vérifie:

```bash
curl http://localhost:3000/api/health
```

Si tu utilises le frontend séparément, il doit pointer vers le backend sur `http://localhost:3000`.

### 2. Erreur PDF au démarrage

Si Node affiche une erreur liée à `pdf-parse` ou à un fichier dans `test/data`, il faut généralement nettoyer et réinstaller les dépendances:

```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

Sur Windows, si `rm -rf` n’est pas disponible:

```powershell
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
npm install
```

### 3. Erreur: Ollama non disponible

Vérifie:

```bash
ollama list
```

Puis assure-toi que les modèles existent:

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

### 4. Erreur: ChromaDB non disponible

Le moteur vectoriel doit être accessible sur le port configuré.

Teste:

```bash
curl http://localhost:8000
```

Si le service n’existe pas, démarre-le avec Docker.

## Commandes utiles

### Lancer tout le nécessaire

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
docker start chromadb
cd backend
npm install
npm run dev
```

### Vérifier la santé du backend

```bash
curl http://localhost:3000/api/health
```

### Tester les sources

```bash
curl http://localhost:3000/api/sources
```

## Sécurité et limites

- Le projet reste local: les documents ne partent pas vers une API cloud.
- Les réponses dépendent fortement de la qualité du document importé.
- Les PDF scannés sans texte extractible peuvent poser problème.
- ChromaDB est utilisé comme stockage vectoriel local, ce qui simplifie l’architecture.

## Améliorations possibles

1. Ajouter un vrai découpage par page pour les citations PDF.
2. Ajouter le streaming des réponses.
3. Ajouter un mode de suppression de documents.
4. Ajouter une indexation hybride mot-clé + sémantique.
5. Ajouter une évaluation automatique de la qualité des réponses.

## License

MIT

A **NotebookLM-like** personalized learning assistant that ingests your course materials (PDF, DOCX, TXT), embeds them into a local vector store, and answers questions with **clear source citations** — all running locally with no API keys.

## Architecture

```mermaid
graph TD
    subgraph Frontend["Frontend — Plain HTML/CSS/JS"]
        UI["Upload & Chat UI"]
    end

    subgraph Backend["Backend — Node.js + Express"]
        API["REST API"]
        subgraph Ingestion["Ingestion Pipeline"]
            Parser["File Parser<br/>pdf-parse / mammoth"]
            Chunker["RecursiveCharacterTextSplitter<br/>1000 chars, 200 overlap"]
            Embedder["OllamaEmbeddings<br/>nomic-embed-text"]
        end
        subgraph RAG["RAG Chain — LCEL"]
            Retriever["ChromaDB Retriever<br/>top-k=4"]
            Prompt["Citation Prompt"]
            LLM["ChatOllama<br/>llama3.2"]
            Output["StringOutputParser"]
        end
    end

    subgraph Storage["Local Storage"]
        Chroma["ChromaDB<br/>Docker :8000"]
        Disk["./data/"]
    end

    UI -->|POST /api/upload| API
    UI -->|POST /api/query| API
    UI -->|GET /api/sources| API
    API --> Parser --> Chunker --> Embedder --> Chroma
    API --> Retriever --> Chroma
    Retriever --> Prompt --> LLM --> Output --> API
    Parser -.->|save file| Disk
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js + Express.js |
| **LLM** | Ollama (llama3.2 — local, 3B params) |
| **Embeddings** | Ollama (nomic-embed-text — 768 dims) |
| **Vector Store** | ChromaDB (Docker container) |
| **RAG Framework** | LangChain.js (LCEL) |
| **File Parsing** | pdf-parse, mammoth |
| **Frontend** | Plain HTML + CSS + vanilla JS |

## Prerequisites

- **Node.js** ≥ 18
- **Docker** (for ChromaDB)
- **Ollama** — [ollama.com](https://ollama.com)

## Quick Start

### 1. Pull Ollama Models

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

### 2. Start ChromaDB

```bash
docker run -d -p 8000:8000 --name chromadb chromadb/chroma
```

### 3. Install & Run

```bash
cd backend
npm install
npm start
```

Open **http://localhost:3000** in your browser.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload` | Upload a file (multipart, field: `file`) |
| `POST` | `/api/query` | Ask a question `{ "question": "..." }` |
| `GET` | `/api/sources` | List all uploaded documents |
| `GET` | `/api/health` | Server health + config check |

## Project Structure

```
projet-ati/
├── backend/
│   ├── src/
│   │   ├── server.js           # Express entry point
│   │   ├── config.js           # Centralized configuration
│   │   ├── routes/
│   │   │   ├── upload.js       # POST /api/upload
│   │   │   ├── query.js        # POST /api/query
│   │   │   └── sources.js      # GET /api/sources
│   │   ├── ingestion/
│   │   │   ├── parser.js       # PDF/DOCX/TXT parsing
│   │   │   ├── chunker.js      # Text splitting + metadata
│   │   │   └── embedder.js     # Embedding + ChromaDB storage
│   │   ├── rag/
│   │   │   ├── chain.js        # LCEL RAG chain
│   │   │   ├── retriever.js    # Vector retriever + formatter
│   │   │   └── prompts.js      # Citation prompt template
│   │   └── utils/
│   │       └── logger.js       # Colored console logger
│   ├── package.json
│   └── .env
├── frontend/
│   ├── index.html              # Main UI
│   ├── styles.css              # Dark glassmorphism theme
│   └── app.js                  # Frontend logic
├── data/                       # Uploaded files (gitignored)
├── vectorstore/                # Reserved for local DB
├── README.md
└── .gitignore
```

## Configuration

All settings are in `backend/.env`:

```env
OLLAMA_BASE_URL=http://localhost:11434
LLM_MODEL=llama3.2
EMBEDDING_MODEL=nomic-embed-text
CHROMA_URL=http://localhost:8000
CHROMA_COLLECTION=research_assistant
CHUNK_SIZE=1000
CHUNK_OVERLAP=200
RETRIEVER_K=4
PORT=3000
```

## License

MIT
