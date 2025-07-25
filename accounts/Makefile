# Makefile for FakeBank Accounts Microservice Docker operations

# Variables
DOCKER_REGISTRY ?= docker.io
DOCKER_ORG ?= fakebank
SERVICE_NAME = accounts
IMAGE_NAME = $(DOCKER_REGISTRY)/$(DOCKER_ORG)/$(SERVICE_NAME)
VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo "dev")
BUILD_DATE = $(shell date -u +"%Y-%m-%dT%H:%M:%SZ")
GIT_COMMIT = $(shell git rev-parse --short HEAD 2>/dev/null || echo "unknown")

# Docker Compose files
COMPOSE_BASE = docker-compose.yml
COMPOSE_DEV = docker-compose.override.yml
COMPOSE_PROD = docker-compose.prod.yml

# Colors for output
CYAN = \033[0;36m
GREEN = \033[0;32m
RED = \033[0;31m
NC = \033[0m # No Color

.PHONY: help
help: ## Show this help message
	@echo '$(CYAN)FakeBank Accounts Microservice - Docker Commands$(NC)'
	@echo ''
	@echo 'Usage:'
	@echo '  $(GREEN)make$(NC) $(CYAN)[target]$(NC)'
	@echo ''
	@echo 'Targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: build
build: ## Build Docker image for development
	@echo "$(CYAN)Building development image...$(NC)"
	docker-compose build

.PHONY: build-prod
build-prod: ## Build production Docker image
	@echo "$(CYAN)Building production image...$(NC)"
	docker build \
		--file Dockerfile.production \
		--target production \
		--build-arg BUILD_DATE=$(BUILD_DATE) \
		--build-arg VERSION=$(VERSION) \
		--build-arg GIT_COMMIT=$(GIT_COMMIT) \
		--tag $(IMAGE_NAME):$(VERSION) \
		--tag $(IMAGE_NAME):latest \
		.

.PHONY: up
up: ## Start services in development mode
	@echo "$(CYAN)Starting services in development mode...$(NC)"
	docker-compose up -d
	@echo "$(GREEN)Services started! Access at http://localhost:3002$(NC)"

.PHONY: up-prod
up-prod: ## Start services in production mode
	@echo "$(CYAN)Starting services in production mode...$(NC)"
	docker-compose -f $(COMPOSE_BASE) -f $(COMPOSE_PROD) up -d

.PHONY: down
down: ## Stop and remove containers
	@echo "$(CYAN)Stopping services...$(NC)"
	docker-compose down

.PHONY: down-all
down-all: ## Stop services and remove volumes
	@echo "$(RED)Stopping services and removing volumes...$(NC)"
	docker-compose down -v

.PHONY: logs
logs: ## Show service logs
	docker-compose logs -f accounts

.PHONY: logs-tail
logs-tail: ## Show last 100 lines of logs
	docker-compose logs --tail=100 accounts

.PHONY: shell
shell: ## Open shell in running container
	@echo "$(CYAN)Opening shell in accounts container...$(NC)"
	docker-compose exec accounts sh

.PHONY: test
test: ## Run tests in container
	@echo "$(CYAN)Running tests...$(NC)"
	docker-compose exec accounts npm test

.PHONY: test-watch
test-watch: ## Run tests in watch mode
	@echo "$(CYAN)Running tests in watch mode...$(NC)"
	docker-compose exec accounts npm run test:watch

.PHONY: lint
lint: ## Run linting in container
	@echo "$(CYAN)Running linter...$(NC)"
	docker-compose exec accounts npm run lint

.PHONY: format
format: ## Run code formatter
	@echo "$(CYAN)Formatting code...$(NC)"
	docker-compose exec accounts npm run format

.PHONY: health
health: ## Check service health
	@echo "$(CYAN)Checking service health...$(NC)"
	@curl -f http://localhost:3002/api/v1/health || echo "$(RED)Service is not healthy$(NC)"

.PHONY: stats
stats: ## Show container statistics
	docker stats --no-stream $(shell docker-compose ps -q)

.PHONY: clean
clean: down ## Clean up containers and images
	@echo "$(CYAN)Cleaning up Docker resources...$(NC)"
	docker image prune -f
	docker container prune -f

.PHONY: clean-all
clean-all: down-all ## Deep clean including volumes and all images
	@echo "$(RED)Performing deep clean...$(NC)"
	docker system prune -af --volumes

.PHONY: push
push: build-prod ## Push image to registry
	@echo "$(CYAN)Pushing image to registry...$(NC)"
	docker push $(IMAGE_NAME):$(VERSION)
	docker push $(IMAGE_NAME):latest

.PHONY: pull
pull: ## Pull latest image from registry
	@echo "$(CYAN)Pulling latest image...$(NC)"
	docker pull $(IMAGE_NAME):latest

.PHONY: scan
scan: build-prod ## Scan image for vulnerabilities
	@echo "$(CYAN)Scanning image for vulnerabilities...$(NC)"
	docker scan $(IMAGE_NAME):latest || true

.PHONY: size
size: ## Show image size
	@echo "$(CYAN)Image sizes:$(NC)"
	@docker images $(IMAGE_NAME) --format "table {{.Repository}}:{{.Tag}}\t{{.Size}}"

.PHONY: env
env: ## Show example environment variables
	@echo "$(CYAN)Example environment variables:$(NC)"
	@cat .env.example

.PHONY: network
network: ## Create Docker network if not exists
	@echo "$(CYAN)Creating Docker network...$(NC)"
	@docker network create fakebank-network 2>/dev/null || echo "Network already exists"

# Development shortcuts
.PHONY: dev
dev: network up logs ## Start development environment and show logs

.PHONY: prod
prod: network build-prod up-prod ## Build and start production environment

.PHONY: restart
restart: down up ## Restart services

.PHONY: rebuild
rebuild: down build up ## Rebuild and restart services