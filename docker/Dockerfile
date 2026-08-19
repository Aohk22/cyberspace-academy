FROM ubuntu:24.04

EXPOSE 3000

RUN apt-get update && apt-get install -y npm

WORKDIR /app

RUN <<_EOF_
	git clone https://github.com/Aohk22/cyberspace-academy .
	npm i
	npm exec react-router-build
_EOF_

CMD ["npm", "exec", "react-router-serve", "./build/server/index.js"]
