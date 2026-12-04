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
| Security scanning | Trivy, Syft, TruffleHog | Trivy, GitLab Secret Detection, GitLab SAST |

Pipeline logic lives in `scripts/` and is shared by both platforms. See
[docs/docs/platforms.md](docs/docs/platforms.md) for setup and known differences.

This project's home is [GitHub](https://github.com/tbowman01/grapes), where issues and pull requests live. [GitLab](https://gitlab.com/tbowman01/grapes) is a mirror that runs the GitLab pipelines; see [Mirroring GitHub to GitLab](docs/docs/platforms.md#mirroring-github-to-gitlab).

---

## 🚀 Features
- 🤖 **AI-Powered Evaluation**: Promptfoo evaluations of code review, security, performance and Q&A prompts across models, with HTML, cost and baseline reports.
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
 ┣ 📂 .adr               # Architecture decision records
 ┣ 📜 CODEOWNERS         # shared by both platforms
 ┣ 📜 renovate.json
 ┣ 📂 containers
 ┃ ┗ 📂 automation-runner  # Dockerfile and entrypoint
 ┣ 📂 docs               # Docusaurus site (docs/docs) and roadmap (docs/vision)
 ┣ 📂 eval               # Promptfoo config, datasets, baselines
 ┣ 📂 scripts            # Shared pipeline logic (used by both platforms)
 ┣ 📂 src
 ┃ ┣ 📂 evaluation
 ┃ ┃ ┗ 📜 evaluator.py
 ┃ ┗ 📜 main.py
 ┣ 📂 tests
 ┃ ┗ 📜 test_main.py
 ┣ 📜 Makefile
 ┣ 📜 .gitignore
 ┣ 📜 README.md
 ┣ 📜 CONTRIBUTING.md
 ┣ 📜 LICENSE
 ┗ 📜 requirements.txt
```

---

## 🛠️ Getting Started

### Prerequisites
- Python 3.11+
- Node.js 26+ (current LTS)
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
# Smoke test: whole pipeline, no model or API key needed
make eval-local EVAL_CONFIG=examples/smoke.yaml
make report

# All 40 test cases against a local Ollama model
make eval-local   # uses npx promptfoo; or `make eval` to run in the container image
```
See [eval/README.md](eval/README.md) for providers and datasets.

### Guides
Worked examples, each with the problem it solves:
- [Your first evaluation](docs/docs/guides/first-evaluation.md): check your setup end to end without a model
- [Catch a prompt regression](docs/docs/guides/regression-gate.md): fail a PR/MR when a prompt change lowers the pass rate
- [Compare models on security review](docs/docs/guides/compare-models.md): pick the local model that finds the most vulnerabilities

---

## 🤝 Contributing
We welcome contributions! Please review [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📜 License
Licensed under MIT License.

---

## 🔮 Roadmap
- [x] GitHub Pages / GitLab Pages docs auto-deployment
- [x] GitHub and GitLab (including self-managed) support
- [ ] Real evaluation results in PR/MR comments
- [ ] AI-powered PR/MR review comments
- [ ] Multi-model evaluation orchestration

See the [full roadmap](docs/vision/roadmap.md) for Year 1 (complete), the 2027 plan and the 2028 outlook.
