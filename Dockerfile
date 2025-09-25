# Use Node.js official image as base
FROM node:20-alpine

# Set working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install all dependencies (including devDependencies for building)
RUN npm install

# Copy rest of the application code
COPY . .

# Build the NestJS app
RUN npm run build

# Remove devDependencies after build to reduce image size
RUN npm prune --production

# Create uploads directory
RUN mkdir -p uploads

# Expose port 3000
EXPOSE 3000

# Set NODE_ENV to production
ENV NODE_ENV=production

# Start the app
CMD ["npm", "run", "start:prod"]
