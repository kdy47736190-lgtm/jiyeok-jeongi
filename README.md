# 우리 지역 전기, 남을까 모자랄까

우리 지역이 2025년에 전기를 얼마나 만들고 얼마나 썼는지 공식 통계로 보여 주는 사이트입니다.

**사이트:** https://kdy47736190-lgtm.github.io/jiyeok-jeongi/

![사이트 미리보기](assets/img/og.png)

## 무엇을 볼 수 있나

- **지역 찾기**: 지도에서 시·도를 누르면 만든 전기, 쓴 전기, 자급률이 나옵니다. 2016년부터 2025년까지의 변화를 지도에서 재생할 수 있습니다.
- **왜 다를까**: 원자력·석탄 설비가 있는 지역과 없는 지역을 비교하고, 큰 발전소 22곳의 위치를 보여 줍니다.
- **무엇이 문제일까**: 송전선 건설 갈등과 산업용 지역요금제를 양쪽 의견으로 정리했습니다.
- **데이터 보고서**: 계산 방법, 전체 표, 한계, 출처가 있습니다. 인쇄하거나 PDF로 저장할 수 있습니다.

## 계산

자급률(%) = 지역 발전량 ÷ 지역 판매전력량 × 100

17개 시·도의 발전량(595,649GWh)과 판매량(549,417GWh) 합계는 전국 통계와 일치합니다.

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 글과 화면 구성 (사이트와 보고서) |
| `assets/js/data.js` | 전기 자료. 숫자를 고칠 때는 이 파일만 바꿉니다 |
| `assets/js/map.js` | 시·도 경계선 |
| `assets/js/app.js` | 지도, 그래프, 화면 전환 |
| `assets/css/style.css` | 색과 배치 |
| `data/*.csv` | 내려받을 수 있는 표 |

`main` 브랜치에 올리면 GitHub Pages에 1~2분 안에 반영됩니다. 따로 설치할 프로그램은 없습니다.

`data.js`의 숫자를 바꾸면 지도와 그래프, 표가 함께 바뀝니다. 다만 `index.html`의 문장에 적힌 숫자와 `data/*.csv`는 직접 고쳐야 합니다.

## 자료

- 전력거래소 전력통계정보시스템(EPSIS): [지역별 발전량](https://epsis.kpx.or.kr/epsisnew/selectEkgeGepGbaChart.do?menuId=060104), [시도별 용도별 판매전력량](https://epsis.kpx.or.kr/epsisnew/selectEksaAscAsaChart.do?menuId=060405), [지역별 발전설비](https://epsis.kpx.or.kr/epsisnew/selectEkfaFclFbaChart.do?menuId=020704), [전력손실량](https://epsis.kpx.or.kr/epsisnew/selectEksaPlrChart.do?menuId=060700)
- [K-Energy Insight](https://kenergyinsight.kr/regions.html): 2016~2025년 자급률, 용도별 비중, 발전설비 구성, 발전소 목록
- 송전선과 요금제 기사는 보고서의 출처에 있습니다.

## 저작권 표시

- 지도: [svg-maps](https://github.com/VictorCazanave/svg-maps)의 South Korea 지도. [MapSVG](https://mapsvg.com/maps/south-korea) 지도를 바탕으로 한 것이며 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko)입니다. 점의 수를 줄이고 제주, 울릉도, 독도의 위치를 옮겼습니다.
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), SIL Open Font License 1.1
