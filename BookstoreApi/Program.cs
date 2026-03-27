using BookstoreApi.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddDbContext<BookstoreContext>(options =>
    options.UseSqlite("Data Source=Data/Bookstore.sqlite"));
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowClient", policy =>
        policy.SetIsOriginAllowed(origin =>
            Uri.TryCreate(origin, UriKind.Absolute, out var uri) &&
            uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase))
            .AllowAnyHeader()
            .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowClient");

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

app.Run();
