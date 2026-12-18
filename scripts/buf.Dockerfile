ARG BUF_VERSION=1.76.0

FROM bufbuild/buf:${BUF_VERSION}

ARG TARGETARCH

ARG PROTOVALIDATE_LINGUI_VERSION=1.3.0

RUN set -eu; \
    case "${TARGETARCH}" in \
        amd64) LINGUI_TARGET="x86_64-unknown-linux-musl" ;; \
        arm64) LINGUI_TARGET="aarch64-unknown-linux-musl" ;; \
        *) echo "Unsupported architecture: ${TARGETARCH}" >&2; exit 1 ;; \
    esac; \
    wget -O /tmp/protovalidate-lingui.tar.gz \
        "https://github.com/comradesharf/protovalidate-extensions/releases/download/v${PROTOVALIDATE_LINGUI_VERSION}/protoc-gen-protovalidate-lingui-${PROTOVALIDATE_LINGUI_VERSION}-${LINGUI_TARGET}.tar.gz"; \
    tar -xzf /tmp/protovalidate-lingui.tar.gz -C /usr/local/bin protoc-gen-protovalidate-lingui; \
    chmod +x /usr/local/bin/protoc-gen-protovalidate-lingui; \
    rm /tmp/protovalidate-lingui.tar.gz

WORKDIR /workspace
