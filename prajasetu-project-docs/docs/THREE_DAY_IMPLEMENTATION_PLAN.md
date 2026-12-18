# Three-Day Implementation Plan -- PrajaSetu

## Objective

Deliver a polished, deployed and documented MVP by 18 December 2026,
leaving 19 December for submission.

This is an intensive plan assuming approximately 8--10 focused hours per
day, stable scope and early deployment.

## Day 1 -- 16 December: Foundation and core UI

### Project setup

-   Create GitHub repository.
-   Create Next.js App Router application.
-   Configure TypeScript, Tailwind and shadcn/ui.
-   Create Supabase project.
-   Configure Auth and SSR clients.
-   Add environment variable template.
-   Create SQL migrations and seed data.
-   Configure Telugu and English dictionaries.

### Core screens

-   Login.
-   Dashboard shell and navigation.
-   Dashboard metrics.
-   Grievance list.
-   Grievance detail.
-   Activity timeline component.

### Data integration

-   Connect pages to PostgreSQL.
-   Implement filters and pagination.
-   Add role-specific navigation.
-   Apply initial RLS policies.
-   Deploy initial application to Vercel.

**Deliverable:** Live application with authentication, dashboard,
grievance list and details using seeded database records.

## Day 2 -- 17 December: Workflow and AI

### Workflow

-   Assignment and reassignment.
-   Status transition validation.
-   Clarification records.
-   Optional field enquiry creation.
-   Mobile inspection form.
-   Photo/document uploads.
-   Field report submission.
-   Department action records.
-   ATR editor and submission.
-   Review decisions.
-   Activity history.

### AI

-   Server-side Gemini integration.
-   Telugu petition summary.
-   Field note structuring.
-   ATR draft.
-   Review completeness check.
-   Zod output validation.
-   Human editing and confirmation.

**Deliverable:** Complete working grievance lifecycle with AI-assisted
documentation.

## Day 3 -- 18 December: Testing and submission readiness

### Testing

-   Run five main scenarios.
-   Test role permissions and RLS.
-   Test invalid transitions.
-   Test file access.
-   Test AI grounding and failure handling.
-   Fix critical UI/API defects.

### Deployment

-   Apply production migrations.
-   Configure environment variables.
-   Create demo accounts.
-   Seed synthetic records.
-   Test production login and workflow.
-   Verify mobile layout.

### Documentation

-   Complete README.
-   Add screenshots.
-   Add architecture and workflow diagrams.
-   Document setup and environment variables.
-   Document assumptions and limitations.
-   Record walkthrough video.
-   Verify GitHub repository access.

**Deliverable:** Production-ready demonstration and complete repository
documentation.

## 19 December: Submission

Submit: - GitHub repository link. - Live application link. - Demo login
credentials. - Optional walkthrough video.

## Scope protection

If time is tight, defer:

-   Full offline synchronisation.
-   GIS mapping.
-   Advanced charts.
-   PDF export.
-   Complex speech recognition.
-   Actual Prajavani integration.

Do not sacrifice: - Authentication and authorization. - Core workflow. -
Field enquiry. - ATR and human review. - Activity history. - Telugu
usability. - Production deployment. - README and demo credentials.
