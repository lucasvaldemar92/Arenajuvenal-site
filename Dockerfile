FROM nginx:1.27-alpine

# Remove configuração padrão do Nginx
RUN rm -f /etc/nginx/conf.d/default.conf

# Configuração enxuta para site estático
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf

# Conteúdo estático atual (será atualizado para a raiz multipáginas no card #2)
COPY ArenaJuvenal-front/ /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1
