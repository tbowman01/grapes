---
sidebar_position: 1
---

# Installation

Get GRAPES Hub up and running on your local machine.

## Prerequisites

Before installing GRAPES, ensure you have:

- **Node.js** 26 (current LTS) or higher
- **Python** 3.11 or higher
- **Docker** 24.0 or higher
- **Git** 2.0 or higher
- **Make** (usually pre-installed on Linux/macOS)

### Optional
- **GitHub CLI** (`gh`) or **GitLab CLI** (`glab`) for enhanced platform integration
- **Ollama** for local AI model inference

## Installation Steps

### 1. Clone the Repository

```bash
# GitHub
git clone https://github.com/tbowman01/grapes.git
# or GitLab (use your own project URL)
git clone https://gitlab.com/<namespace>/grapes.git

cd grapes
```

GRAPES detects whether it is on GitHub or GitLab automatically; run
`make provider` to confirm. See [GitHub & GitLab](../platforms) for platform setup.

### 2. Run Initial Setup

```bash
make setup
```

This command will:
- Create `.env` from `.env.example`
- Install Node.js dependencies
- Display next steps

### 3. Configure Environment

Edit `.env` with your specific configuration:

```bash
# Image settings
# GitHub: ghcr.io   |   GitLab: registry.gitlab.com
IMAGE_REGISTRY=ghcr.io
IMAGE_OWNER=your-github-username-or-gitlab-namespace
IMAGE_NAME=grapes/automation-runner
IMAGE_TAG=latest

# Evaluation configuration
EVAL_MODEL_PROVIDER=ollama
EVAL_MODEL=llama3.1:8b

# For OpenAI (optional)
# OPENAI_API_KEY=sk-...

# For Anthropic (optional)
# ANTHROPIC_API_KEY=sk-ant-...
```

### 4. Build Container Image

```bash
make image
```

This builds the automation runner container using a multi-stage Dockerfile with a distroless base.

### 5. Verify Installation

```bash
# Check Docker image
docker images | grep grapes

# Run help command
make help
```

## Installing Ollama (Optional)

For local AI model inference:

### macOS
```bash
brew install ollama
ollama serve
```

### Linux
```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama serve
```

### Pull a Model
```bash
ollama pull llama3.1:8b
```

## Troubleshooting

### Docker Permission Issues

On Linux, add your user to the docker group:

```bash
sudo usermod -aG docker $USER
newgrp docker
```

### Node.js Version Issues

Use nvm to manage Node versions:

```bash
nvm install 26
nvm use 26
```

### Port Conflicts

If Ollama's default port (11434) is in use, start Ollama on another port and
point Promptfoo at it in `.env`:

```bash
OLLAMA_HOST=127.0.0.1:11435 ollama serve
# .env
OLLAMA_BASE_URL=http://localhost:11435
```

## Next Steps

- [Your first evaluation](../guides/first-evaluation) - Check the install with a no-model smoke test
- [Quick Start Guide](quick-start) - Run your first evaluation
- [Configuration](configuration) - Detailed configuration options
