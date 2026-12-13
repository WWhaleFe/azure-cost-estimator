# Cloudflare Pages 배포

기존 Vercel 배포 설정과 프런트 코드를 유지한 채 Cloudflare Pages 에서도 앱을 실행할 수 있다.

## Git 저장소 연결

1. Cloudflare 대시보드에서 **Workers & Pages → Create → Pages → Connect to Git** 으로 이동한다.
2. Git 제공자 접근을 허용하고 이 저장소를 연결한다.
3. 프로젝트 루트를 저장소 루트로 두고 아래 빌드 설정을 입력한다.

| 설정 | 값 |
| --- | --- |
| Framework preset | 없음(None) 또는 Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 환경변수 | `NODE_VERSION=22` (Vite 7 요구사항 `^20.19.0 \|\| >=22.12.0` 충족) |

Cloudflare Pages 는 저장소 루트의 `functions/` 폴더를 자동 인식한다. `functions/api/prices.js` 가 `/api/prices` 로 연결되어 프런트와 같은 오리진에서 Azure 가격을 조회한다. 별도 API 주소 설정은 필요 없다. 대상은 `https://prices.azure.com` 으로 제한된다.

빌드 설정은 [Cloudflare 빌드 구성](https://developers.cloudflare.com/pages/configuration/build-configuration/)과 [Node 버전 설정](https://developers.cloudflare.com/pages/configuration/build-image/)을 참고한다.

## 로컬 확인

의존성이 설치된 저장소 루트에서 실행한다.

```sh
npm run build && npx wrangler@latest pages dev dist
```

터미널에 표시된 로컬 주소로 앱에 접속한다. API 는 다음 경로로 확인할 수 있다.

```text
/api/prices?url=https%3A%2F%2Fprices.azure.com%2Fapi%2Fretail%2Fprices
```

Wrangler 는 로컬 실행 도구로 사용하며 프로젝트 의존성에 추가할 필요는 없다.

## Web Analytics 주의

Vercel 전용 Web Analytics 스크립트인 `/_vercel/insights/script.js` 는 Cloudflare 에서 404 가 발생하지만 앱 동작에는 영향이 없다. 기존 프런트 코드는 그대로 유지한다.

## 무료 한도와 스트리밍

Pages Functions 는 Workers 무료 한도를 공유한다. 하루 요청 한도는 10만 건이며, 요청당 CPU 시간 한도는 10ms 이다. 업스트림 응답을 기다리는 네트워크 대기 시간은 CPU 시간에 포함되지 않는다. 정적 파일 요청은 Functions 를 호출하지 않으면 무료이며 무제한이다.

CPU 사용을 줄이기 위해 GET 응답은 업스트림 본문을 문자열로 읽거나 JSON 으로 파싱하지 않고 `upstream.body` 스트림을 그대로 `Response` 에 넘긴다. HEAD 응답은 본문 없이 반환하며 업스트림에 `content-length` 가 있을 때만 전달한다.

한도는 [Pages Functions 요금](https://developers.cloudflare.com/pages/functions/pricing/)과 [Workers 제한](https://developers.cloudflare.com/workers/platform/limits/)을 참고한다.
