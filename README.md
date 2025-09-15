# Notes SaaS Application

## Multi-Tenancy Implementation

This application uses a **shared schema** approach for multi-tenancy. This means that all tenants' data resides within the same MongoDB database and collections (e.g., `users`, `notes`, `tenants`).  A `tenant` field (a string representing the tenant's slug) is added to the `User` and `Note` models to differentiate data belonging to different tenants.

### Why Shared Schema?

I chose the shared schema approach for the following reasons:

*   **Simplicity:** It's easier to set up and manage than schema-per-tenant or database-per-tenant approaches.
*   **Resource Efficiency:** It consumes fewer database resources compared to database-per-tenant.
*   **Suitable for Scale:** For this project's scale, the shared schema provides a good balance between isolation and manageability.

### Data Isolation

Data isolation is enforced at the application level through the following mechanisms:

*   **Authentication:** Users are authenticated using JWTs, which include the tenant slug in the payload.
*   **Authorization:** API endpoints use the `requireAuth` middleware to verify the JWT and extract the tenant slug.
*   **Query Filtering:** All database queries for `User` and `Note` models include a filter on the `tenant` field to ensure that only data belonging to the current tenant is accessed. For example:

    ```javascript
    // Example: Fetching notes for a specific tenant
    Note.find({ tenant: tenant.slug })
    ```

    This ensures that users can only access data associated with their tenant.
*   **Role-Based Access Control (RBAC):** Certain endpoints (e.g., `/tenants/:slug/users`, `/tenants/:slug/upgrade`) are restricted to users with the `Admin` role within their respective tenants. This prevents unauthorized access to tenant management functions.

### Considerations

While the shared schema approach is suitable for this project, it's important to consider its limitations for larger, more complex applications:

*   **Potential for Data Breaches:** Although safeguards are in place, there's a theoretical risk of data leakage if a vulnerability is exploited.
*   **Performance:** As the database grows, query performance may degrade due to the need to filter by tenant.
*   **Migration Complexity:** Migrating data between tenants can be more complex than with schema-per-tenant or database-per-tenant approaches.

For larger applications with stricter isolation requirements, a schema-per-tenant or database-per-tenant approach may be more appropriate.