# 🍇 GRAPES (Git Remote AI Powered Evaluation Solution)

A powerful AI-driven automation hub for code evaluation, workflow orchestration, and developer productivity, leveraging GitHub Actions, GitLab CI/CD and open-source AI models.

---

## 🌐 Supported Platforms

| | GitHub | GitLab (.com & self-managed) |
|---|---|---|
| CI/CD | `.github/workflows/` | `.gitlab-ci.yml`, `.gitlab/ci/` |
| Container registry | GHCR | GitLab Container Registry |
| Docs hosting | GitHub Pages | GitLab Pages |
| Dependency updates | Dependabot or Renovate | Renovate |
| Security scanning | Trivy, Syft, TruffleHog | Trivy, GitLab Secret Detection |

Pipeline logic lives in `scripts/` and is shared by both platforms. See
[docs/docs/platforms.md](docs/docs/platforms.md) for setup and known differences.

---

## 🚀 Features
- 🤖 **AI-Powered Evaluation**: Automated code reviews, test coverage reports, and dependency analysis.
- 🔐 **Security Checks**: Integrated scanning for vulnerabilities, secrets, and compliance.
- ⚡ **Workflow Automation**: CI/CD workflows with AI-assisted optimization.
- 📝 **Documentation & ADRs**: Auto-generate documentation, ADR indexes, and project pages.
- 📦 **Dependency Management**: Supports Renovate (GitHub & GitLab) or Dependabot (GitHub) for dependency updates.

---

## 📂 Repository Structure
```
📦 grapes-hub
 ┣ 📂 .github            # GitHub Actions workflows, templates, Dependabot
 ┃ ┣ 📂 workflows
 ┃ ┗ 📜 labels.yml
 ┣ 📂 .gitlab            # GitLab CI includes, generated issue/MR templates
 ┃ ┗ 📂 ci
 ┣ 📜 .gitlab-ci.yml
 ┣ 📜 CODEOWNERS         # shared by both platforms
 ┣ 📜 renovate.json
 ┣ 📂 docs
 ┃ ┣ 📜 index.md
 ┃ ┗ 📜 adr-index.md
 ┣ 📂 src
 ┃ ┣ 📂 evaluation
 ┃ ┃ ┗ 📜 evaluator.py
 ┃ ┣ 📂 models
 ┃ ┗ 📜 main.py
 ┣ 📂 tests
 ┃ ┗ 📜 test_main.py
 ┣ 📂 scripts
 ┃ ┣ 📜 setup.sh
 ┃ ┗ 📜 run-eval.sh
 ┣ 📂 .adr
 ┃ ┗ 📜 0001-record-architecture.md
 ┣ 📜 .gitignore
 ┣ 📜 README.md
 ┣ 📜 CONTRIBUTING.md
 ┣ 📜 LICENSE
 ┗ 📜 requirements.txt
```

---

## 🛠️ Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- GitHub CLI (`gh`) or GitLab CLI (`glab`) (optional)
- Docker (optional)

### Installation
```bash
# Clone the repository (GitHub or GitLab)
git clone https://github.com/YOUR-ORG/grapes-hub.git
# git clone https://gitlab.com/YOUR-NAMESPACE/grapes-hub.git
cd grapes-hub

# Confirm which Git provider was detected
make provider

# Install dependencies
pip install -r requirements.txt
```

### Run Locally
```bash
python src/main.py
```

### Run Evaluation
```bash
bash scripts/run-eval.sh
```

---

## 🤝 Contributing
We welcome contributions! Please review [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📜 License
Licensed under MIT License.

---

## 🔮 Roadmap
- [ ] AI-powered PR summaries
- [ ] Multi-model evaluation orchestration
- [ ] Real-time feedback in PR comments
- [x] GitHub Pages / GitLab Pages docs auto-deployment
