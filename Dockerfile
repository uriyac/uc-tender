# UC TENDER — אימג' לפריסה בענן (Render). השרת מגיש גם את ה-API וגם את הממשק (prototype/).
FROM node:22-slim
WORKDIR /app
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev --include=optional
COPY server ./server
COPY prototype ./prototype
ENV NODE_ENV=production \
    UCT_DATA_DIR=/var/data \
    SECURE_COOKIES=1 \
    SEED=empty \
    PORT=3000
EXPOSE 3000
CMD ["node", "server/src/index.js"]
