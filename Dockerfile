FROM node:20-slim AS build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --only=production
COPY server.js ./
COPY lib/ ./lib/
COPY routes/ ./routes/
COPY --from=build /app/client/dist ./client/dist
EXPOSE 8080
ENV PORT=8080
CMD ["node", "server.js"]
