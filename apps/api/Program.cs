using EduBot.Api.Data;
using EduBot.Api.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("EduBotDb")
        ?? throw new InvalidOperationException(
            "Connection string EduBotDb is missing")));

// Add services to the container.
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/weatherforecast", () =>
{
    var forecast =  Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast
        (
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
})
.WithName("GetWeatherForecast");

if (app.Environment.IsDevelopment())
{
    app.MapGet("/api/health/db", async (AppDbContext db) =>
    {
        bool connected = await db.Database.CanConnectAsync();

        return connected
            ? Results.Ok(new { status = "ok", database = "connected" })
            : Results.StatusCode(503);
    });
}

app.MapGet("/api/courses", async (AppDbContext db) =>
{
    var courses = await db.Courses
        .AsNoTracking()
        .OrderBy(c => c.Id)
        .Select(c => new
        {
            c.Id,
            c.Title,
            c.Description,
            LessonCount = c.Lessons.Count
        })
        .ToListAsync();

    return Results.Ok(courses);
});

if (app.Environment.IsDevelopment())
{
    app.MapPost("/api/courses", async (
        CreateCourseRequest request,
        AppDbContext db) =>
    {
        if (string.IsNullOrWhiteSpace(request.Title))
        {
            return Results.BadRequest("Название курса обязательно");
        }

        var course = new Course
        {
            Title = request.Title.Trim(),
            Description = request.Description?.Trim()
        };

        db.Courses.Add(course);
        await db.SaveChangesAsync();

        return Results.Created(
            $"/api/courses/{course.Id}",
            new { course.Id, course.Title, course.Description });
    });
}


if (app.Environment.IsDevelopment())
{
    app.MapPost("/api/courses/{courseId:int}/lessons",
        async (int courseId, CreateLessonRequest request, AppDbContext db) =>
    {
        if (string.IsNullOrWhiteSpace(request.Title) || request.Order < 1)
            return Results.BadRequest("Укажи название и порядок урока от 1");

        bool courseExists = await db.Courses.AnyAsync(c => c.Id == courseId);

        if (!courseExists)
            return Results.NotFound("Курс не найден");

        var lesson = new Lesson
        {
            CourseId = courseId,
            Title = request.Title.Trim(),
            Order = request.Order
        };

        db.Lessons.Add(lesson);
        await db.SaveChangesAsync();

        return Results.Created(
            $"/api/courses/{courseId}/lessons",
            new { lesson.Id, lesson.CourseId, lesson.Title, lesson.Order });
    });
}

app.MapGet("/api/courses/{courseId:int}/lessons",
    async (int courseId, AppDbContext db) =>
{
    var lessons = await db.Lessons
        .AsNoTracking()
        .Where(l => l.CourseId == courseId)
        .OrderBy(l => l.Order)
        .Select(l => new { l.Id, l.Title, l.Order })
        .ToListAsync();

    return Results.Ok(lessons);
});


app.Run();

record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}

public record CreateCourseRequest(
    string Title,
    string? Description
);

public record CreateLessonRequest(string Title, int Order);