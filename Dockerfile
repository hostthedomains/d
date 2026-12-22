FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
# Commit package-lock.json and switch to "npm ci" for reproducible builds.
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY src ./src
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s CMD wget -qO- http://127.0.0.1:${PORT:-4000}/health || exit 1
CMD ["node", "src/server.js"]
