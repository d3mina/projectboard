FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

COPY src/ProjectBoard/ProjectBoard.csproj src/ProjectBoard/
RUN dotnet restore src/ProjectBoard/ProjectBoard.csproj

COPY src/ProjectBoard/ src/ProjectBoard/
RUN dotnet publish src/ProjectBoard/ProjectBoard.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app

LABEL org.opencontainers.image.source="https://github.com/d3mina/projectboard"
LABEL org.opencontainers.image.description="ProjectBoard: non-Kanban column-per-project personal overview dashboard"

ENV ASPNETCORE_URLS=http://+:8080
ENV PROJECTBOARD_DATA_DIR=/data/_board

COPY --from=build /app/publish ./
RUN mkdir -p /data/_board && chmod -R a+rX /app

EXPOSE 8080
VOLUME ["/data/_board"]

ENTRYPOINT ["dotnet", "ProjectBoard.dll"]
