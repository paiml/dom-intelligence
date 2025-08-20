# DOM Intelligence System - Main Makefile
# Byzantine Fault-Tolerant Real Estate Market Analysis Tool

# Tool detection
DENO := $(shell command -v deno 2>/dev/null)

# Colors
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[0;33m
CYAN := \033[0;36m
NC := \033[0m

.DEFAULT_GOAL := help
.PHONY: help all test lint format check clean install validate deploy

help: ## Show this help message
	@echo "╔════════════════════════════════════════════════════════════╗"
	@echo "║     🏠 DOM Intelligence System - Spanish Real Estate      ║"
	@echo "╚════════════════════════════════════════════════════════════╝"
	@echo ""
	@echo "$(CYAN)📊 Main Commands:$(NC)"
	@echo "────────────────────────────────────────────────────────────"
	@grep -h -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}' | sort
	@echo ""
	@echo "$(YELLOW)🔧 Status: Foundation implementation in progress$(NC)"
	@echo "$(YELLOW)📋 Next: Portal extractors and consensus engine$(NC)"

all: validate ## Run all validation checks

install: ## Install dependencies
	@echo "$(CYAN)📦 Installing dependencies...$(NC)"
	@if [ -z "$(DENO)" ]; then \
		curl -fsSL https://deno.land/install.sh | sh; \
	fi
	@deno cache deps.ts
	@echo "$(GREEN)✅ Dependencies installed!$(NC)"

test: ## Run all tests with coverage
	@echo "$(CYAN)🧪 Running tests...$(NC)"
	@deno test --allow-all --coverage=coverage
	@echo "$(GREEN)✅ Tests passed!$(NC)"

test-coverage: test ## Generate coverage report
	@deno coverage coverage --lcov --output=coverage.lcov
	@deno coverage coverage

lint: ## Run linter
	@echo "$(CYAN)🔍 Linting...$(NC)"
	@deno lint

format: ## Format code
	@echo "$(CYAN)✨ Formatting...$(NC)"
	@deno fmt

format-check: ## Check code formatting
	@echo "$(CYAN)🔍 Checking format...$(NC)"
	@deno fmt --check

check: ## Type check
	@echo "$(CYAN)🔧 Type checking...$(NC)"
	@find scripts -name "*.ts" -exec deno check {} \;

validate: format-check lint check test ## Run all validations

clean: ## Clean generated files
	@rm -rf coverage coverage.lcov dist

deploy: ## Build standalone binary
	@echo "$(CYAN)🏗️ Building binary...$(NC)"
	@deno compile --allow-all --output=dist/dom-intelligence scripts/main.ts
	@echo "$(GREEN)✅ Binary built: dist/dom-intelligence$(NC)"

run: ## Run the application
	@echo "$(CYAN)🚀 Running DOM Intelligence System...$(NC)"
	@deno run --allow-all scripts/main.ts

dev: ## Run in development mode with watch
	@echo "$(CYAN)👁️ Running in watch mode...$(NC)"
	@deno task dev