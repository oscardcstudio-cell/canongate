# Canongate : SvelteKit (adapter-node). Build puis image d'exécution allégée.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM node:24-slim AS run
WORKDIR /app
# Le chat n'installe rien de plus : le SDK Claude Agent apporte son propre binaire (dépendance optionnelle par plateforme).
ENV NODE_ENV=production BODY_SIZE_LIMIT=16M
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/maquette ./maquette
COPY --from=build /app/package.json ./package.json
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
# Démarre en root le temps de rendre le volume (/data) à l'utilisateur « node », puis l'application tourne sans privilèges.
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "build"]
