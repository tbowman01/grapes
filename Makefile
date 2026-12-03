.PHONY: help provider login image push sbom scan eval eval-local report cost-report baseline-compare docs-install docs-dev docs-build clean lint format test setup

# Load environment variables from .env if it exists
ifneq (,$(wildcard ./.env))
    include .env
    export
endif

# Default values if not set in .env
# GitHub: ghcr.io   |   GitLab: registry.gitlab.com (or your instance's registry host)
# For GitLab set IMAGE_OWNER to your namespace and IMAGE_NAME to <project>/automation-runner.
IMAGE_REGISTRY ?= ghcr.io
IMAGE_OWNER ?= tbowman01
IMAGE_NAME ?= grapes/automation-runner
IMAGE_TAG ?= latest

FULL_IMAGE_NAME = $(IMAGE_REGISTRY)/$(IMAGE_OWNER)/$(IMAGE_NAME):$(IMAGE_TAG)

# Evaluation config (relative to eval/) and baseline used by baseline-compare.
# Override per run, e.g. `make eval-local EVAL_CONFIG=examples/smoke.yaml`.
EVAL_CONFIG ?= promptfoo.yaml
BASELINE ?= eval/baselines/baseline-example.json

help: ## Show this help message
	@echo "GRAPES Hub - Available Make Targets"
	@echo "======================================"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

provider: ## Show the detected Git provider (GitHub/GitLab) and repository URLs
	@bash -c '. scripts/lib/git-provider.sh; \
		echo "Provider : $$GIT_PROVIDER"; \
		echo "Host     : $$GIT_HOST"; \
		echo "Project  : $$REPO_SLUG"; \
		echo "URL      : $$REPO_URL"; \
		echo "Issues   : $$ISSUES_URL"'

login: ## Log in to the container registry (REGISTRY_USER + REGISTRY_TOKEN from env/.env)
	@test -n "$(REGISTRY_USER)" && test -n "$(REGISTRY_TOKEN)" || { \
		echo "Set REGISTRY_USER and REGISTRY_TOKEN (see .env.example)"; exit 1; }
	@echo "$(REGISTRY_TOKEN)" | docker login $(IMAGE_REGISTRY) -u $(REGISTRY_USER) --password-stdin

image: ## Build automation runner Docker image
	@echo "Building $(FULL_IMAGE_NAME)..."
	docker build -t $(FULL_IMAGE_NAME) \
		-f containers/automation-runner/Dockerfile .
	@echo "Image built successfully: $(FULL_IMAGE_NAME)"

push: ## Push image to the container registry (GHCR or GitLab Container Registry)
	@echo "Pushing $(FULL_IMAGE_NAME)..."
	docker push $(FULL_IMAGE_NAME)
	@echo "Image pushed successfully"

sbom: ## Generate SBOM with Syft
	@echo "Generating SBOM for $(FULL_IMAGE_NAME)..."
	syft $(FULL_IMAGE_NAME) -o cyclonedx-json > sbom.json
	@echo "SBOM generated: sbom.json"

scan: ## Vulnerability scan with Trivy
	@echo "Scanning $(FULL_IMAGE_NAME) for vulnerabilities..."
	trivy image --scanners vuln --severity HIGH,CRITICAL $(FULL_IMAGE_NAME)

eval: ## Run Promptfoo evaluations in the automation runner image (EVAL_CONFIG=...)
	@echo "Running evaluations ($(EVAL_CONFIG))..."
	@# Run as your UID so results can be written to the mounted eval/ directory;
	@# HOME=/tmp gives Promptfoo a writable config dir for that UID.
	@# Provider settings are passed through only when set (env or .env).
	docker run --rm \
		-v $(PWD)/eval:/work \
		-w /work \
		--user $$(id -u):$$(id -g) -e HOME=/tmp \
		$(if $(OLLAMA_BASE_URL),-e OLLAMA_BASE_URL) \
		$(if $(OPENAI_API_KEY),-e OPENAI_API_KEY) \
		$(if $(ANTHROPIC_API_KEY),-e ANTHROPIC_API_KEY) \
		--network host \
		$(FULL_IMAGE_NAME) \
		promptfoo eval -c $(EVAL_CONFIG) -o output/latest.json

eval-local: ## Run evaluations locally with npx, without Docker (EVAL_CONFIG=...)
	@echo "Running evaluations locally ($(EVAL_CONFIG))..."
	cd eval && npx --yes promptfoo@latest eval -c $(EVAL_CONFIG) -o output/latest.json

report: ## Generate HTML report from latest evaluation results
	@echo "Generating evaluation report..."
	node scripts/generate-report.mjs eval/output/latest.json eval/output/report.html
	@echo "Report available at: eval/output/report.html"

cost-report: ## Generate cost tracking report
	@echo "Generating cost report..."
	node scripts/cost-tracker.mjs eval/output
	@echo "Cost report generated"

baseline-compare: ## Compare current results against a baseline (BASELINE=...)
	@echo "Comparing against baseline $(BASELINE)..."
	@if [ ! -f eval/output/latest.json ]; then \
		echo "Error: No latest.json found. Run evaluations first."; \
		exit 1; \
	fi
	@if [ ! -f "$(BASELINE)" ]; then \
		echo "Error: Baseline $(BASELINE) not found. Create a baseline first."; \
		exit 1; \
	fi
	node scripts/baseline-compare.mjs eval/output/latest.json "$(BASELINE)"

docs-install: ## Install documentation dependencies
	@echo "Installing documentation dependencies..."
	cd docs && npm ci

docs-dev: ## Start documentation dev server
	@echo "Starting documentation dev server..."
	cd docs && npm run start

docs-build: ## Build documentation site
	@echo "Building documentation site..."
	node scripts/docs-build.mjs

lint: ## Run linter
	@echo "Running linter..."
	npm run lint

format: ## Format code with Prettier
	@echo "Formatting code..."
	npm run format

test: ## Run tests (Node script tests and Python unit tests)
	@echo "Running tests..."
	npm test
	python3 -m unittest discover -s tests

clean: ## Clean build artifacts and caches
	@echo "Cleaning build artifacts..."
	rm -rf node_modules docs/node_modules docs/build docs/.docusaurus
	rm -f sbom.json trivy-results.json
	rm -rf eval/results eval/output
	@echo "Clean complete"

setup: ## Initial setup (copy .env.example, install dependencies)
	@echo "Setting up GRAPES Hub..."
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env file from .env.example - please update with your values"; \
	else \
		echo ".env already exists, skipping..."; \
	fi
	@echo "Installing dependencies..."
	npm install
	@echo "Setup complete! Edit .env and run 'make image' to build the automation runner."

.DEFAULT_GOAL := help
