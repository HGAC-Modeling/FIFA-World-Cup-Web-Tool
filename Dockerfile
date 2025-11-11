# Serve with nginx
FROM crcitdevprd001.azurecr.io/base/nginx:latest
COPY /fifaweb /usr/share/nginx/html/