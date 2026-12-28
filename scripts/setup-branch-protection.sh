#!/bin/bash
set -euo pipefail
# Setup branch protection rules for CI/CD workflow

SCRIPT_DIR="$(dirname "$0")"
CONFIG_FILE="$SCRIPT_DIR/branch-protection.json"

echo "Setting up branch protection rules for main branch..."

# Check if config file exists
if [ ! -f "$CONFIG_FILE" ]; then
  echo "❌ Error: branch-protection.json not found at $CONFIG_FILE"
  exit 1
fi

# Apply branch protection using JSON config file
gh api repos/:owner/:repo/branches/main/protection \
  --method PUT \
  --input "$CONFIG_FILE"

echo "✅ Branch protection rules configured successfully!"
