#!/usr/bin/env bash
# Gắn tag cho một commit theo "version" trong package.json của chính commit đó: "1.2.0" -> v1.2.0.
#   bash scripts/tag-release.sh <commit> [--dry-run]
# - Version có hậu tố (1.2.0-test, 1.2.0-rc.1) là bản thử: không gắn tag (exit 0).
# - Tag đã có trên origin (cùng commit hay commit cũ hơn): giữ nguyên, không dời, không đẩy đè (exit 0),
#   nên push không tăng package.json thì bỏ qua êm.
# Test: tag-release.test.js
set -u

sha="${1-}"
dry_run=false
if [[ "${2-}" == "--dry-run" ]]; then dry_run=true; fi

if [[ -z "$sha" ]]; then
  echo "Usage: tag-release.sh <commit> [--dry-run]" >&2
  exit 2
fi

full="$(git rev-parse --verify "${sha}^{commit}" 2> /dev/null)" || {
  echo "Unknown commit: ${sha}" >&2
  exit 1
}

pkg_json="$(git show "${full}:package.json" 2> /dev/null)" || {
  echo "No package.json in commit ${full}." >&2
  exit 1
}

version="$(printf '%s\n' "$pkg_json" | grep -oE '"version"[[:space:]]*:[[:space:]]*"[^"]*"' | head -1 | sed -E 's/^"version"[[:space:]]*:[[:space:]]*"([^"]*)"$/\1/')"
if [[ -z "$version" ]]; then
  echo "Missing \"version\" in package.json of ${full}." >&2
  exit 1
fi

if [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+-[A-Za-z0-9.-]+$ ]]; then
  echo "Pre-release version (${version}): no tag."
  exit 0
fi

if [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Invalid \"version\" in package.json of ${full}: '${version}' (expected X.Y.Z)." >&2
  exit 1
fi

tag="v${version}"
echo "tag=${tag}"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then echo "tag=${tag}" >> "$GITHUB_OUTPUT"; fi

if [[ "$dry_run" == true ]]; then exit 0; fi

existing="$(git ls-remote --tags origin "refs/tags/${tag}" | cut -f1)"
if [[ -n "$existing" ]]; then
  echo "The tag ${tag} already exists on ${existing}: skipping (package.json was not bumped)."
  exit 0
fi

git tag "$tag" "$full" || exit 1
git push --quiet origin "refs/tags/${tag}" || {
  echo "Could not push the tag ${tag}." >&2
  exit 1
}
echo "Tagged ${full} as ${tag}."
