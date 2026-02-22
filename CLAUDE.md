# Lending Prototype - Development Guidelines

## Git Push Workflow

**After every `git push`, verify GitHub Actions succeeded:**

1. Check the workflow run at: https://github.com/[owner]/lending-prototype/actions
2. Confirm the "Deploy to Cloudflare Pages" workflow completes successfully
3. If the build fails, fix the issue before continuing with other work

The CI/CD pipeline runs on every push to `main` and deploys to Cloudflare Pages. A failed build means the site won't update.

### Quick Verification

```bash
# Check latest workflow run status via gh CLI
gh run list --limit 1

# View details of the latest run
gh run view --log
```

### Common Build Failures

- **TypeScript errors** - Run `npm run build` locally before pushing
- **Missing dependencies** - Ensure `package-lock.json` is committed
- **Import errors** - Check that all imports use correct paths (`@/` alias or relative)

## Project Structure

- `frontend/` - React + Vite static site
- `etl/` - Python data processing (run locally, commit JSON outputs)
- `data/` - Raw CSV data (gitignored)
- `docs/` - Project documentation

## Development Commands

```bash
cd frontend
npm run dev      # Start dev server (http://localhost:5173)
npm run build    # Build for production
npm run test     # Run tests
```
