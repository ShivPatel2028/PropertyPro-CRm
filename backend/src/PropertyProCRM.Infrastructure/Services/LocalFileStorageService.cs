using PropertyProCRM.Application.Common.Interfaces;

namespace PropertyProCRM.Infrastructure.Services;

public class LocalFileStorageService : IFileStorageService
{
    private readonly string _webRootPath;

    public LocalFileStorageService(string webRootPath)
    {
        _webRootPath = webRootPath;
    }

    public async Task<string> SaveFileAsync(Stream fileStream, string fileName, string folder, CancellationToken ct = default)
    {
        var safeExt = Path.GetExtension(fileName);
        var uniqueName = $"{Guid.NewGuid():N}{safeExt}";
        var targetDir = Path.Combine(_webRootPath, "uploads", folder);
        Directory.CreateDirectory(targetDir);

        var fullPath = Path.Combine(targetDir, uniqueName);
        await using var outStream = new FileStream(fullPath, FileMode.Create);
        await fileStream.CopyToAsync(outStream, ct);

        return $"/uploads/{folder}/{uniqueName}";
    }

    public Task DeleteFileAsync(string relativeUrl, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(relativeUrl)) return Task.CompletedTask;
        var trimmed = relativeUrl.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var fullPath = Path.Combine(_webRootPath, trimmed);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }
        return Task.CompletedTask;
    }
}
