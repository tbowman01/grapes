# ============================================
# Build Stage - Install dependencies
# ============================================
FROM node:26-trixie AS build

WORKDIR /app

# Install system dependencies for native modules (e.g. Promptfoo's SQLite driver)
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json package*.json* ./

# Install the project's production dependencies. Create node_modules first:
# with no production dependencies, npm 11 (Node 26) creates no directory and
# the COPY into the runtime stage fails.
RUN mkdir -p node_modules && (npm ci --omit=dev || npm install --omit=dev)

# Install the bundled Promptfoo CLI (the runtime has no npm/npx, so it can't be
# fetched at run time). The version and `overrides` for vulnerable transitive
# dependencies live in containers/automation-runner/promptfoo/package.json,
# which Dependabot keeps current.
COPY containers/automation-runner/promptfoo/package.json /opt/promptfoo/package.json
RUN cd /opt/promptfoo \
    && npm install --omit=dev --no-audit --no-fund \
    && /usr/local/bin/node node_modules/promptfoo/dist/src/entrypoint.js --version \
    && npm ls cross-spawn ws --all | grep -E 'cross-spawn@|ws@' | sort -u

# Working directory owned by the distroless nonroot user (UID/GID 65532), so
# results can be written without a mount. Distroless has no shell to chown.
RUN mkdir -p /work

# ============================================
# Runtime Stage - Distroless for security
# ============================================
# No shell, npm or npx. The image's own Node (/nodejs/bin/node, same major
# version and Debian release as the build stage, so native modules match)
# runs entrypoint.mjs, which dispatches to promptfoo / node.
FROM gcr.io/distroless/nodejs26-debian13:nonroot

COPY --from=build --chown=65532:65532 /work /work
WORKDIR /work

COPY --from=build /app/node_modules /usr/local/lib/node_modules
COPY --from=build /opt/promptfoo /opt/promptfoo
COPY containers/automation-runner/entrypoint.mjs /opt/entrypoint.mjs

ENV NODE_PATH=/usr/local/lib/node_modules \
    PROMPTFOO_DISABLE_TELEMETRY=1 \
    PROMPTFOO_DISABLE_UPDATE=1

# Use non-root user (distroless default; HOME=/home/nonroot is writable)
USER nonroot

# Default: print Node and Promptfoo versions. Run evaluations with e.g.
#   docker run --rm -v "$PWD/eval:/work" <image> promptfoo eval -c promptfoo.yaml
ENTRYPOINT ["/nodejs/bin/node", "/opt/entrypoint.mjs"]
CMD ["--version"]
