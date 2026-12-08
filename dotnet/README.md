# SXL for .NET

`Sxl.Core` is the .NET implementation of the repository's authoritative SXL core 0.2 specification.

## Build and verify

```sh
dotnet build dotnet/Sxl.slnx --configuration Release
dotnet run --project dotnet/Sxl.Core.Tests/Sxl.Core.Tests.csproj --configuration Release -- conformance/core-0.2.json
dotnet pack dotnet/Sxl.Core/Sxl.Core.csproj --configuration Release --no-build
```

The test runner consumes the same portable conformance corpus as the TypeScript reference implementation. The package version and SXL specification version are intentionally independent.
