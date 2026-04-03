using BookstoreApi.Data;
using BookstoreApi.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// ── Services ──────────────────────────────────────────────
builder.Services.AddOpenApi();
builder.Services.AddDbContext<BookstoreContext>(options =>
    options.UseSqlite("Data Source=Data/Bookstore.sqlite"));

// CORS: allow localhost for dev and Azure Static Web Apps for production
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowClient", policy =>
        policy.WithOrigins(
                "http://localhost:5173",
                "http://localhost:3000",
                builder.Configuration["FrontendUrl"] ?? ""
            )
            .SetIsOriginAllowed(origin =>
                Uri.TryCreate(origin, UriKind.Absolute, out var uri) &&
                (uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                 || uri.Host.EndsWith(".azurestaticapps.net", StringComparison.OrdinalIgnoreCase)))
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowClient");

// ── READ: paginated book listing with optional sort & category filter ──
app.MapGet("/api/books", async (
    BookstoreContext db,
    int page = 1,
    int pageSize = 5,
    string sort = "title_asc",
    string? category = null) =>
{
    page = Math.Max(page, 1);
    pageSize = Math.Clamp(pageSize, 1, 50);

    var query = db.Books.AsNoTracking();

    if (!string.IsNullOrWhiteSpace(category))
    {
        var trimmed = category.Trim();
        query = query.Where(b => b.Category == trimmed);
    }

    query = sort.ToLowerInvariant() switch
    {
        "title_desc" => query.OrderByDescending(b => b.Title),
        _ => query.OrderBy(b => b.Title)
    };

    var totalBooks = await query.CountAsync();
    var books = await query
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .ToListAsync();

    return Results.Ok(new
    {
        books,
        totalBooks,
        page,
        pageSize,
        totalPages = (int)Math.Ceiling(totalBooks / (double)pageSize)
    });
});

// ── READ: distinct category list for the sidebar filter ──
app.MapGet("/api/categories", async (BookstoreContext db) =>
{
    var categories = await db.Books.AsNoTracking()
        .Select(b => b.Category)
        .Where(c => c != null && c != "")
        .Distinct()
        .OrderBy(c => c)
        .ToListAsync();

    return Results.Ok(categories);
});

// ── READ: single book by primary key (used by admin edit form) ──
app.MapGet("/api/books/{id:int}", async (BookstoreContext db, int id) =>
{
    var book = await db.Books.FindAsync(id);
    return book is null ? Results.NotFound() : Results.Ok(book);
});

// ── CREATE: add a new book to the database ──
app.MapPost("/api/books", async (BookstoreContext db, Book book) =>
{
    db.Books.Add(book);
    await db.SaveChangesAsync();
    return Results.Created($"/api/books/{book.BookID}", book);
});

// ── UPDATE: modify an existing book by ID ──
app.MapPut("/api/books/{id:int}", async (BookstoreContext db, int id, Book updated) =>
{
    var book = await db.Books.FindAsync(id);
    if (book is null) return Results.NotFound();

    book.Title = updated.Title;
    book.Author = updated.Author;
    book.Publisher = updated.Publisher;
    book.ISBN = updated.ISBN;
    book.Classification = updated.Classification;
    book.Category = updated.Category;
    book.PageCount = updated.PageCount;
    book.Price = updated.Price;

    await db.SaveChangesAsync();
    return Results.Ok(book);
});

// ── DELETE: remove a book by ID ──
app.MapDelete("/api/books/{id:int}", async (BookstoreContext db, int id) =>
{
    var book = await db.Books.FindAsync(id);
    if (book is null) return Results.NotFound();

    db.Books.Remove(book);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();
