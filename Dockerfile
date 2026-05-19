# # Serve the static site with nginx.
# # Default to the public nginx:alpine base so any organization can build this
# # without needing access to a private registry. If your organization mirrors or
# # hardens a custom nginx image inside its own Azure Container Registry, update
# # the FROM line accordingly (see README -> "Update the Dockerfile for your
# # environment").
# FROM nginx:alpine

# # Copy the application's static files into nginx's document root so
# # index.html becomes the site root and all relative paths (css/, js/, data/,
# # assets/) resolve correctly.
# COPY /fifaweb /usr/share/nginx/html/


# Serve with nginx
FROM crcitdevprd001.azurecr.io/base/nginx:latest
COPY /fifaweb /usr/share/nginx/html/
