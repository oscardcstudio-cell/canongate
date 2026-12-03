# Canongate : SvelteKit (adapter-node). Build puis image d'exécution allégée.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM node:24-slim AS run
WORKDIR /app
# Le CLI Claude Code sert au chat (étape 4).
RUN npm i -g @anthropic-ai/claude-code
ENV NODE_ENV=production BODY_SIZE_LIMIT=Infinity
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/maquette ./maquette
COPY --from=build /app/package.json ./package.json
CMD ["node", "build"]
