# Phase 7a – Verification of Final Polish & Release (initial)

## Verification Steps

1. **Check performance optimizations**:
   ```bash
   # Dynamic imports for code splitting
   grep -r "dynamic.*import" src/app/
   grep -r "lazy.*import" src/components/
   
   # Next.js Image optimization
   grep -r "next/image" src/components/
   grep -r "<Image" src/components/
   
   # Bundle analysis available
   ls -la .next/analyze/
   ```

2. **Verify accessibility compliance**:
   ```bash
   # Semantic HTML
   grep -r "<main\|<nav\|<aside\|<section" src/
   
   # ARIA labels and roles
   grep -r "aria-label\|aria-describedby\|role=" src/components/ | wc -l | grep -E "^[2-9][0-9]"
   
   # Focus indicators
   grep -r "focus-visible:\|focus:" src/components/
   
   # Color contrast in theme
   grep -r "contrast.*AA\|wcag" src/styles/
   ```

3. **Check error boundaries**:
   ```bash
   # Error boundary components
   ls -la src/components/ErrorBoundary.tsx
   grep -r "ErrorBoundary" src/app/
   
   # Error pages
   ls -la src/app/error.tsx
   ls -la src/app/not-found.tsx
   ```

4. **Verify loading states**:
   ```bash
   # Skeleton components
   grep -r "Skeleton\|skeleton" src/components/
   
   # Loading states in components
   grep -r "loading.*?" src/components/ | grep -E "skeleton\|spinner"
   ```

5. **Test Storybook setup**:
   ```bash
   # Storybook configuration
   ls -la .storybook/main.ts
   ls -la .storybook/preview.ts
   
   # Story files exist
   find src -name "*.stories.tsx" | wc -l | grep -E "^[1-9][0-9]"
   
   # Storybook builds
   npm run build-storybook
   ```

6. **Check documentation completeness**:
   ```bash
   # README sections
   grep -E "Installation|Usage|Development|Testing|Deployment" README.md
   grep -E "FakeBank.*Customer.*Service.*Portal" README.md
   
   # Contributing guide
   grep -E "Code.*Style|Testing|Pull.*Request" CONTRIBUTING.md
   
   # License
   grep -E "MIT License" LICENSE
   ```

7. **Verify branding assets**:
   ```bash
   # Favicon exists and is valid
   file public/favicon.ico | grep -E "icon\|image"
   
   # OG image for social sharing
   file public/og-image.png | grep "PNG"
   identify public/og-image.png | grep -E "1200x630"
   ```

8. **Check SEO configuration**:
   ```bash
   # Metadata in layout
   grep -r "metadata.*title\|description" src/app/layout.tsx
   
   # Robots.txt
   ls -la src/app/robots.txt
   grep -E "User-agent\|Sitemap" src/app/robots.txt
   
   # Sitemap
   ls -la src/app/sitemap.xml
   ```

9. **Test pre-commit hooks**:
   ```bash
   # Husky installed
   ls -la .husky/pre-commit
   grep -E "lint\|test\|typecheck" .husky/pre-commit
   ```

10. **Bundle size verification**:
    ```bash
    # Build and check sizes
    npm run build
    
    # Check initial JS bundle
    ls -lh .next/static/chunks/app/*.js | head -5
    
    # Total size under 200KB
    du -sh .next/static/chunks/app/ | grep -E "^[1-9][0-9]K|1[0-9][0-9]K"
    ```

11. **Security audit**:
    ```bash
    # No console.logs in production
    ! grep -r "console.log" src/ --include="*.ts" --include="*.tsx" | grep -v "eslint-disable"
    
    # No exposed secrets
    ! grep -r "SECRET\|PASSWORD\|KEY" src/ | grep -E "=.*['\"].*[a-zA-Z0-9]"
    
    # Security headers configured
    grep -r "Content-Security-Policy\|X-Frame-Options" next.config.js
    ```

12. **Final production test**:
    ```bash
    # Production build succeeds
    npm run build
    
    # All tests pass
    npm run test
    npm run test:e2e
    
    # Type checking passes
    npm run typecheck
    
    # Linting passes
    npm run lint
    
    # Production server starts
    npm start &
    sleep 5
    curl -f http://localhost:3000 && kill %1
    ```

13. **Environment configuration**:
    ```bash
    # Production template exists
    ls -la .env.production
    
    # All required vars documented
    grep -E "NEXT_PUBLIC_.*_URL" .env.production
    diff .env.example .env.production || true
    ```

14. **Verify all checklist items are marked complete**:
    ```bash
    ! grep -E "\[ \]" project-plans/initial/07-final-polish.md
    ```

## Outcome

If all verification steps pass, output:
✅ Phase 7 verification passed - FakeBank Customer Service Portal is ready for deployment!

Otherwise, list all failures:
❌ Phase 7 verification failed:
- [specific failure details]