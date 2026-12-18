target "buf" {
  dockerfile = "scripts/buf.Dockerfile"
  tags = ["tampin-buf"]
  args = {
    "BUF_VERSION"                  = "1.76.0"
    "PROTOVALIDATE_LINGUI_VERSION" = "1.3.0"
  }
}
