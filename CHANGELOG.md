# Changelog

## [2.3.0](https://github.com/gravity-ui/charts/compare/v2.2.0...v2.3.0) (2026-12-30)


### Features

* **funnel:** support initial segment visibility ([#911](https://github.com/gravity-ui/charts/issues/911)) ([7cfba58](https://github.com/gravity-ui/charts/commit/7cfba584eab4453a56353550138a63e12368c3aa))
* **x-range:** support grouping series within a category ([#913](https://github.com/gravity-ui/charts/issues/913)) ([73d97df](https://github.com/gravity-ui/charts/commit/73d97dfeb69a728a9098ade556aa86251d2d954a))


### Bug Fixes

* **bar-x:** preserve non-overlapping SVG labels ([#895](https://github.com/gravity-ui/charts/issues/895)) ([6b22d82](https://github.com/gravity-ui/charts/commit/6b22d827b1c2c41ac7b42a4a733058772f9c06c5))
* **bar-y:** mirror percent stacks on a reversed X axis ([#910](https://github.com/gravity-ui/charts/issues/910)) ([73224d6](https://github.com/gravity-ui/charts/commit/73224d62b88701714152437803451f4d153c7ee8))
* **bar-y:** respect padding for per-point data labels ([#908](https://github.com/gravity-ui/charts/issues/908)) ([2ba5f21](https://github.com/gravity-ui/charts/commit/2ba5f21c3f1393d4da9833d99b0eb1bf2d818396))
* correct mixed-series tooltip selection and preserve original points ([#916](https://github.com/gravity-ui/charts/issues/916)) ([46560ae](https://github.com/gravity-ui/charts/commit/46560ae14d3e6824aa03aecc9c771875fb96c0b4))
* **deps:** update vulnerable dependencies and move development to Node.js 24 ([#912](https://github.com/gravity-ui/charts/issues/912)) ([5d33712](https://github.com/gravity-ui/charts/commit/5d3371256f65c808997e2377b6802e5d124c830a))
* keep drawing line and area after zero values on a logarithmic axis ([#918](https://github.com/gravity-ui/charts/issues/918)) ([51aced9](https://github.com/gravity-ui/charts/commit/51aced9e39d7d9b5d04714e56cb40eb2427090e6))
* **legend:** respect item font weight and color ([#914](https://github.com/gravity-ui/charts/issues/914)) ([d4744c7](https://github.com/gravity-ui/charts/commit/d4744c78c17fe68a05be6aaea5be464dfa4e328e))
* preserve transparent gradient stop colors on hover ([#905](https://github.com/gravity-ui/charts/issues/905)) ([9b3df8b](https://github.com/gravity-ui/charts/commit/9b3df8b17b8ea0651dce376657ff7e0aad02a7b4))
* respect inactive opacity across series and treemap HTML labels ([#909](https://github.com/gravity-ui/charts/issues/909)) ([83f4a9b](https://github.com/gravity-ui/charts/commit/83f4a9b483ba69d1d8f889081edcacbc0e8f7435))
* respect per-point data labels in line series ([#907](https://github.com/gravity-ui/charts/issues/907)) ([1e63088](https://github.com/gravity-ui/charts/commit/1e63088e67bf30a053f95bb8858ee3fee0fcd2bc))


### Performance Improvements

* **radar:** replace Delaunay triangulation with a nearest-point scan ([#919](https://github.com/gravity-ui/charts/issues/919)) ([70384c2](https://github.com/gravity-ui/charts/commit/70384c237a838c68293b9d4446f52967fae8ba4d))

## [2.2.0](https://github.com/gravity-ui/charts/compare/v2.1.0...v2.2.0) (2026-12-21)


### Features

* add adaptive placement for waterfall data labels ([#853](https://github.com/gravity-ui/charts/issues/853)) ([b24c3ad](https://github.com/gravity-ui/charts/commit/b24c3adb160f2a517ef8bb2bbfc136e37460f23e))
* add an option to show a single total for mixed-sign stacks ([#863](https://github.com/gravity-ui/charts/issues/863)) ([178e5bb](https://github.com/gravity-ui/charts/commit/178e5bb7de9261a8f67a42ca901df17373403556))
* add area interpolation and fit line Y bounds to curves ([#849](https://github.com/gravity-ui/charts/issues/849)) ([fb6db0d](https://github.com/gravity-ui/charts/commit/fb6db0dc8dd2f1aeb35efea1cdb80ea6a3c5d5a0))
* add chart-level language for number formatting ([#898](https://github.com/gravity-ui/charts/issues/898)) ([8577bdd](https://github.com/gravity-ui/charts/commit/8577bdd145d1ae125f584442717c99d68354154a))
* support per-point visibility for stack total labels ([#897](https://github.com/gravity-ui/charts/issues/897)) ([16814d0](https://github.com/gravity-ui/charts/commit/16814d0e72a67dfd604c291fe40e737a48aa7de1))
* translate chart texts through uikit dictionaries ([#894](https://github.com/gravity-ui/charts/issues/894)) ([97578c9](https://github.com/gravity-ui/charts/commit/97578c9ac03f804fe774d34117d58b4e067bfac2))
* unify bar thickness and add x-range sizing options ([#866](https://github.com/gravity-ui/charts/issues/866)) ([018f221](https://github.com/gravity-ui/charts/commit/018f221125c2d5cc3cadf9b9f1273ec0d1a92373))
* **waterfall:** support cumulative subtotals ([#871](https://github.com/gravity-ui/charts/issues/871)) ([f37b724](https://github.com/gravity-ui/charts/commit/f37b72474e4fbad04c5fc8536f50ca9de1eb1fa1))


### Bug Fixes

* **bar-y:** fit outside data labels within the plot ([#880](https://github.com/gravity-ui/charts/issues/880)) ([3193e26](https://github.com/gravity-ui/charts/commit/3193e26653f8caf7a451c749614f42940d2ec823))
* center area-range labels and align x-range labels ([#877](https://github.com/gravity-ui/charts/issues/877)) ([dab695c](https://github.com/gravity-ui/charts/commit/dab695cf14003ec474bd1ce6b6a293f008ed7966))
* configure trusted publishing ([#876](https://github.com/gravity-ui/charts/issues/876)) ([d986be1](https://github.com/gravity-ui/charts/commit/d986be1053dd4994939aaa99fa12538e127ae79e))
* don't dim the hovered treemap tile ([#890](https://github.com/gravity-ui/charts/issues/890)) ([369f43f](https://github.com/gravity-ui/charts/commit/369f43fe5caa68a26ad45e25ee1932e2754c9e3f))
* expose default area fill opacity in chart options ([#893](https://github.com/gravity-ui/charts/issues/893)) ([1d7bd1f](https://github.com/gravity-ui/charts/commit/1d7bd1ff282b16f11a68100f9144637f0dbfba71))
* honor configured marker fill colors ([#881](https://github.com/gravity-ui/charts/issues/881)) ([defb5ac](https://github.com/gravity-ui/charts/commit/defb5ac82250fd052c2a75b55f9c94c2e192db59))
* keep treemap point colors on hover ([#864](https://github.com/gravity-ui/charts/issues/864)) ([820aaaa](https://github.com/gravity-ui/charts/commit/820aaaae6598e720aa15000b5f260d6113175bfe))
* preserve custom totals for zero stack values ([#861](https://github.com/gravity-ui/charts/issues/861)) ([118930e](https://github.com/gravity-ui/charts/commit/118930e02612c6f995c12a37039fb2ea28aed37f))
* preserve waterfall balances during zoom ([#860](https://github.com/gravity-ui/charts/issues/860)) ([1d32661](https://github.com/gravity-ui/charts/commit/1d326616790f77af7321a77c2f07488e428bc7fc))
* preserve waterfall totals and tooltips when y is null ([#892](https://github.com/gravity-ui/charts/issues/892)) ([fb7865b](https://github.com/gravity-ui/charts/commit/fb7865bf41ef4782631a5e0dcfa4dab41da2c1d9))
* show combined area stack totals at series ends ([#875](https://github.com/gravity-ui/charts/issues/875)) ([f9c2053](https://github.com/gravity-ui/charts/commit/f9c2053f148b35d2c0515aa406ae652c315a60b1))
* **tooltip:** respect point overrides on initial hover and in overlapping x-ranges ([#879](https://github.com/gravity-ui/charts/issues/879)) ([fe831fd](https://github.com/gravity-ui/charts/commit/fe831fd036771b20bc6b1ac52ab5c61bfce7f5de))
* **waterfall:** reject multiple waterfall series ([#878](https://github.com/gravity-ui/charts/issues/878)) ([a4b64fa](https://github.com/gravity-ui/charts/commit/a4b64fa3d5a1b34330b234faf65a9e9b8253c29a))

## [2.1.0](https://github.com/gravity-ui/charts/compare/v2.0.0...v2.1.0) (2026-11-19)


### Features

* add step interpolation for line series ([#831](https://github.com/gravity-ui/charts/issues/831)) ([826607f](https://github.com/gravity-ui/charts/commit/826607f5523ba8557fb9bfe32c630850dc59b7e5))
* support axis grid dash styles ([#844](https://github.com/gravity-ui/charts/issues/844)) ([5aa46b0](https://github.com/gravity-ui/charts/commit/5aa46b076cf1d7dc20941f090214499260a571b6))


### Bug Fixes

* allow all marker symbols for area series ([#843](https://github.com/gravity-ui/charts/issues/843)) ([9a7a660](https://github.com/gravity-ui/charts/commit/9a7a660c2db3e35d3855760c1527bfdaac19ae01))
* preserve zoomed geometry and delegate axis policies to plugins ([#836](https://github.com/gravity-ui/charts/issues/836)) ([bfd16e2](https://github.com/gravity-ui/charts/commit/bfd16e225ef0a89a9b92a689b98d752b04d66ed4))
* prioritize stack totals over segment labels ([#833](https://github.com/gravity-ui/charts/issues/833)) ([a96d282](https://github.com/gravity-ui/charts/commit/a96d282539ae9ce4e5c89f69b3ad9ceaa7d0288a))
* render hover halos for line, area and area-range ([#847](https://github.com/gravity-ui/charts/issues/847)) ([a6955d6](https://github.com/gravity-ui/charts/commit/a6955d6d85fa8c4d61c0ed5a17b2a2079d2a84ba))

## [2.0.0](https://github.com/gravity-ui/charts/compare/v1.73.0...v2.0.0) (2026-11-05)


### ⚠ BREAKING CHANGES

* build real CommonJS and strict ESM like uikit 8 ([#813](https://github.com/gravity-ui/charts/issues/813))
* compile to ES2022 like uikit 8 ([#817](https://github.com/gravity-ui/charts/issues/817))
* migrate deprecated config to isolated v1 adapter ([#812](https://github.com/gravity-ui/charts/issues/812))
* migrate to @gravity-ui/uikit 8 and drop React 17 ([#800](https://github.com/gravity-ui/charts/issues/800))

### Performance Improvements

* replace lodash with es-toolkit ([#818](https://github.com/gravity-ui/charts/issues/818)) ([9c30a19](https://github.com/gravity-ui/charts/commit/9c30a19654d0545a5249ef38f847c374ec8643e3))
* update @gravity-ui/icons to 2.23.1 ([#824](https://github.com/gravity-ui/charts/issues/824)) ([9c30a19](https://github.com/gravity-ui/charts/commit/9c30a19654d0545a5249ef38f847c374ec8643e3))

## [1.73.0](https://github.com/gravity-ui/charts/compare/v1.72.0...v1.73.0) (2026-11-03)


### Features

* support per-point treemap opacity ([#823](https://github.com/gravity-ui/charts/issues/823)) ([7c2e570](https://github.com/gravity-ui/charts/commit/7c2e57038609c5fd224809cee157dbcfa66b7585))

## [1.72.0](https://github.com/gravity-ui/charts/compare/v1.71.0...v1.72.0) (2026-11-02)


### Features

* await committed chart reflow for exports ([#815](https://github.com/gravity-ui/charts/issues/815)) ([33146c3](https://github.com/gravity-ui/charts/commit/33146c368e251d520689f9f6b6d2e3dd4471f086))

## [1.71.0](https://github.com/gravity-ui/charts/compare/v1.70.0...v1.71.0) (2026-10-29)


### Features

* add configurable axis padding ([#783](https://github.com/gravity-ui/charts/issues/783)) ([06d0703](https://github.com/gravity-ui/charts/commit/06d0703e48f891083cb5627a0fb831025a43d169))
* add custom aggregation for stack labels ([#811](https://github.com/gravity-ui/charts/issues/811)) ([ea454b0](https://github.com/gravity-ui/charts/commit/ea454b008fd026358c239035ccf9f97cf886ed1d))
* **waterfall:** support toggling connectors ([#793](https://github.com/gravity-ui/charts/issues/793)) ([bed27c5](https://github.com/gravity-ui/charts/commit/bed27c5babe3889490853bf6ee565820e806faba))


### Bug Fixes

* calculate percentage padding from the initial scale ([#806](https://github.com/gravity-ui/charts/issues/806)) ([3b50450](https://github.com/gravity-ui/charts/commit/3b50450746be79bd73fdcdab81a59670fe3e5ac5))
* position tooltip in transformed SVG screen coordinates ([#801](https://github.com/gravity-ui/charts/issues/801)) ([9ae4278](https://github.com/gravity-ui/charts/commit/9ae42781dcef3d43db272e1726cade9813446226))
* reset range slider state when new data disables the slider ([#814](https://github.com/gravity-ui/charts/issues/814)) ([38abec5](https://github.com/gravity-ui/charts/commit/38abec5a5ca14ab248a095cc7b2fae74e840f831))


### Performance Improvements

* import lodash functions by path ([#808](https://github.com/gravity-ui/charts/issues/808)) ([f95f8e9](https://github.com/gravity-ui/charts/commit/f95f8e9747e473e3e2351438324be0f02297f2c8))

## [1.70.0](https://github.com/gravity-ui/charts/compare/v1.69.0...v1.70.0) (2026-10-23)


### Features

* add adaptive placement for bar data labels ([#790](https://github.com/gravity-ui/charts/issues/790)) ([7b5c7aa](https://github.com/gravity-ui/charts/commit/7b5c7aab170e14730c713f230c3390af6837c585))


### Bug Fixes

* add legend text tooltips and keyboard navigation ([#780](https://github.com/gravity-ui/charts/issues/780)) ([642e0b9](https://github.com/gravity-ui/charts/commit/642e0b98af44b96e78348052a5c596972db7f435))
* **deps:** update vulnerable dependencies ([#794](https://github.com/gravity-ui/charts/issues/794)) ([069ca08](https://github.com/gravity-ui/charts/commit/069ca08f1b2644da10890bb4a984e43c492a07fe))
* **waterfall:** respect disabled data labels ([#792](https://github.com/gravity-ui/charts/issues/792)) ([b52d1e5](https://github.com/gravity-ui/charts/commit/b52d1e5a2adadda88756f4f330284f7f0c288b38))

## [1.69.0](https://github.com/gravity-ui/charts/compare/v1.68.0...v1.69.0) (2026-10-21)


### Features

* add line label anchors and render labels above markers ([#778](https://github.com/gravity-ui/charts/issues/778)) ([6c13fe1](https://github.com/gravity-ui/charts/commit/6c13fe1beca36e41db60ab585a3c6b0403c58ecd))
* support per-series barMaxWidth for bar charts ([#789](https://github.com/gravity-ui/charts/issues/789)) ([a20d26e](https://github.com/gravity-ui/charts/commit/a20d26e394a081b293b4be74d80f495f39b5bd12))

## [1.68.0](https://github.com/gravity-ui/charts/compare/v1.67.1...v1.68.0) (2026-10-16)


### Features

* add chart click targets and nearest queries ([#771](https://github.com/gravity-ui/charts/issues/771)) ([d624058](https://github.com/gravity-ui/charts/commit/d624058f4c27515bd24871ee75c75991b7388947))
* support per-series bar padding ([#777](https://github.com/gravity-ui/charts/issues/777)) ([d2edaec](https://github.com/gravity-ui/charts/commit/d2edaec53f5e2b0e86da07dcb0661fa9ceccbebc))

## [1.67.1](https://github.com/gravity-ui/charts/compare/v1.67.0...v1.67.1) (2026-10-14)


### Bug Fixes

* respect grouping option for bar series ([#764](https://github.com/gravity-ui/charts/issues/764)) ([1d7239b](https://github.com/gravity-ui/charts/commit/1d7239b9f95afeb2c3c3bfda84e1b9ee5561bf91))
* select the nearest shape across series types for tooltip and click ([#772](https://github.com/gravity-ui/charts/issues/772)) ([924afc0](https://github.com/gravity-ui/charts/commit/924afc0e889431976bba06c1360c4333a6e35bd8))

## [1.67.0](https://github.com/gravity-ui/charts/compare/v1.66.0...v1.67.0) (2026-10-13)


### Features

* support opacity for bar series ([#762](https://github.com/gravity-ui/charts/issues/762)) ([a057dd7](https://github.com/gravity-ui/charts/commit/a057dd7e002ef6692c23be9c32fd3393b65e3221))


### Bug Fixes

* apply hover styles to permanent point markers ([#770](https://github.com/gravity-ui/charts/issues/770)) ([213cfe3](https://github.com/gravity-ui/charts/commit/213cfe37ba04db2bfc724a1aec2c1895d06515fb))
* **axis:** preserve separated rotated tick labels ([#765](https://github.com/gravity-ui/charts/issues/765)) ([0e48ff1](https://github.com/gravity-ui/charts/commit/0e48ff1783a4a4d561fd4dbcb0487b7bbb8cada6))
* correct tooltip header formatting and scatter cluster label bounds ([#743](https://github.com/gravity-ui/charts/issues/743)) ([2cf9675](https://github.com/gravity-ui/charts/commit/2cf96757e8ad44290666f76c2edf4d9fbfb8c274))
* preserve legend selection and correct axis domains and tooltips ([#768](https://github.com/gravity-ui/charts/issues/768)) ([1ef645e](https://github.com/gravity-ui/charts/commit/1ef645ec158a19a63b735891e617abb9a719987b))

## [1.66.0](https://github.com/gravity-ui/charts/compare/v1.65.0...v1.66.0) (2026-10-07)


### Features

* **scatter:** add point clustering ([#683](https://github.com/gravity-ui/charts/issues/683)) ([27ed823](https://github.com/gravity-ui/charts/commit/27ed823bb49f1d7aeae37326e089eea9a8d88f80))


### Bug Fixes

* omit legend pagination when there is only one page ([#751](https://github.com/gravity-ui/charts/issues/751)) ([9ac38c2](https://github.com/gravity-ui/charts/commit/9ac38c2ee311559ab6c29091d753580316ade195))
* use interval duration for x-range tooltip values ([#742](https://github.com/gravity-ui/charts/issues/742)) ([ba79938](https://github.com/gravity-ui/charts/commit/ba799383c69209b6e68b94731c6ea9589bc6c691))

## [1.65.0](https://github.com/gravity-ui/charts/compare/v1.64.0...v1.65.0) (2026-10-06)


### Features

* add configurable row spacing for discrete legends ([#745](https://github.com/gravity-ui/charts/issues/745)) ([d1e9de7](https://github.com/gravity-ui/charts/commit/d1e9de718a5584f84dd3ffb80f54d2ccbf88a40f))
* **tooltip:** support series Y axes in tooltip content ([#741](https://github.com/gravity-ui/charts/issues/741)) ([f189853](https://github.com/gravity-ui/charts/commit/f18985398b12fdd7aed657cf72c87c308ef0914a))


### Bug Fixes

* account for per-point marker radius in scatter data labels ([#747](https://github.com/gravity-ui/charts/issues/747)) ([da49ac7](https://github.com/gravity-ui/charts/commit/da49ac7ee2462b4ff48d2feb04c2c3d5478c0387))
* correct waterfall negative totals and Y domain ([#746](https://github.com/gravity-ui/charts/issues/746)) ([33dddea](https://github.com/gravity-ui/charts/commit/33dddea6e21971291c06541c6e4996bcc1ab9d79))
* handle category names consistently with numeric indexes in applyAxisCategoriesOrder ([#736](https://github.com/gravity-ui/charts/issues/736)) ([a474070](https://github.com/gravity-ui/charts/commit/a4740704771bbd4cae2e91d83da64a4a52fdb192))
* preserve missing category values in tooltips ([#740](https://github.com/gravity-ui/charts/issues/740)) ([96ce211](https://github.com/gravity-ui/charts/commit/96ce211510067a47332ec140ee68168719f7c51b))
* prevent crosshair from intercepting pointer events ([#749](https://github.com/gravity-ui/charts/issues/749)) ([d72a669](https://github.com/gravity-ui/charts/commit/d72a669a75e7e57bea564859632f0287638e1ec6))
* validate radar categories before rendering ([#748](https://github.com/gravity-ui/charts/issues/748)) ([9385bec](https://github.com/gravity-ui/charts/commit/9385bec6e7b2564131fe16da3a8c2a78f8c7d35b))

## [1.64.0](https://github.com/gravity-ui/charts/compare/v1.63.0...v1.64.0) (2026-10-05)


### Features

* **axis:** support explicit tick values ([#684](https://github.com/gravity-ui/charts/issues/684)) ([ef50627](https://github.com/gravity-ui/charts/commit/ef50627fe064c80b4b64dd2aa8461312f64ef23c))


### Bug Fixes

* **deps:** update vulnerable dependencies ([#734](https://github.com/gravity-ui/charts/issues/734)) ([b7d2636](https://github.com/gravity-ui/charts/commit/b7d263686f0623409034b5d7b518aa595fc4ddd7))
* preserve gradient colors across zoom and range slider changes ([#718](https://github.com/gravity-ui/charts/issues/718)) ([922e61e](https://github.com/gravity-ui/charts/commit/922e61ee570fa8ff3535a5f25b34b4c14fde2fe3))
* **text:** ignore trailing line breaks in multiline label bounds ([#722](https://github.com/gravity-ui/charts/issues/722)) ([7e790c5](https://github.com/gravity-ui/charts/commit/7e790c54c641bccd18fc4dbd723a0f4840b762d8))

## [1.63.0](https://github.com/gravity-ui/charts/compare/v1.62.0...v1.63.0) (2026-10-01)


### Features

* **chart-config:** add descriptions for string literal values ([#724](https://github.com/gravity-ui/charts/issues/724)) ([a82615e](https://github.com/gravity-ui/charts/commit/a82615e1d349782e175116bb903ed4251c903459))
* **legend:** support multiline labels with itemMaxRowCount ([#703](https://github.com/gravity-ui/charts/issues/703)) ([0ef0341](https://github.com/gravity-ui/charts/commit/0ef0341a1003e4b0d350776281734681d38b9b89))

## [1.62.0](https://github.com/gravity-ui/charts/compare/v1.61.0...v1.62.0) (2026-09-30)


### Features

* **bar-x:** add configurable borders and fix stack geometry ([#711](https://github.com/gravity-ui/charts/issues/711)) ([3367309](https://github.com/gravity-ui/charts/commit/336730978aa04f9b7159fb16d57d529c5949c8f9))
* **legend:** add item click event ([#685](https://github.com/gravity-ui/charts/issues/685)) ([dd1eb13](https://github.com/gravity-ui/charts/commit/dd1eb131f9513bbbbb4f9254df84f75bfcaf2e4f))
* **legend:** support automatic width and maxWidth ([#707](https://github.com/gravity-ui/charts/issues/707)) ([09d7be9](https://github.com/gravity-ui/charts/commit/09d7be998d8a35babe86cd8e9936e99cd61ee575))

## [1.61.0](https://github.com/gravity-ui/charts/compare/v1.60.0...v1.61.0) (2026-09-24)


### Features

* add area range series ([#673](https://github.com/gravity-ui/charts/issues/673)) ([d5f44cb](https://github.com/gravity-ui/charts/commit/d5f44cbd400951326b47ae639c71e4283e1b0a15))
* **legend:** add vertical layout support ([#704](https://github.com/gravity-ui/charts/issues/704)) ([ae70eb6](https://github.com/gravity-ui/charts/commit/ae70eb683281214d704c60191c0dc8675c08db2c))
* **legend:** support pixel strings and percentage widths ([#701](https://github.com/gravity-ui/charts/issues/701)) ([f2137bc](https://github.com/gravity-ui/charts/commit/f2137bc7d59298cf244cebc176cde8ce84cbf361))


### Bug Fixes

* **legend:** match symbol widths to rendered geometry ([#706](https://github.com/gravity-ui/charts/issues/706)) ([8813a0a](https://github.com/gravity-ui/charts/commit/8813a0a531bae14288121819bd3d9c6ed631a30d))
* **legend:** respect width for discrete legends ([#699](https://github.com/gravity-ui/charts/issues/699)) ([ef7352f](https://github.com/gravity-ui/charts/commit/ef7352f23d975b716abdb3bfbf9557441d5f330b))

## [1.60.0](https://github.com/gravity-ui/charts/compare/v1.59.1...v1.60.0) (2026-09-18)


### Features

* add stack total labels for bar and area charts ([#690](https://github.com/gravity-ui/charts/issues/690)) ([8773fa0](https://github.com/gravity-ui/charts/commit/8773fa0aa0d3d351af7ce4c4306e3305da348a1d))
* expose percentage in data label and tooltip formatters ([#672](https://github.com/gravity-ui/charts/issues/672)) ([79edceb](https://github.com/gravity-ui/charts/commit/79edceb283d1965c42a1f3031c21f76f4b6af17f))


### Bug Fixes

* isolate stacks and correct data label overlap ([#693](https://github.com/gravity-ui/charts/issues/693)) ([df8db62](https://github.com/gravity-ui/charts/commit/df8db6264bc04c9f06e21568ddfda2d0c0d89bcc))

## [1.59.1](https://github.com/gravity-ui/charts/compare/v1.59.0...v1.59.1) (2026-09-03)


### Bug Fixes

* **tooltip:** give a custom rowRenderer the series color for area and line ([#687](https://github.com/gravity-ui/charts/issues/687)) ([acc00a8](https://github.com/gravity-ui/charts/commit/acc00a81f63a0af4ed2170f7667da3b71948c638))

## [1.59.0](https://github.com/gravity-ui/charts/compare/v1.58.0...v1.59.0) (2026-09-01)


### Features

* auto placement of dataLabels for line series ([#660](https://github.com/gravity-ui/charts/issues/660)) ([b049b88](https://github.com/gravity-ui/charts/commit/b049b88332065e6b477e462807c4a328689b9f9b))


### Bug Fixes

* keep data labels of the top series in a percent stack ([#682](https://github.com/gravity-ui/charts/issues/682)) ([93ef435](https://github.com/gravity-ui/charts/commit/93ef435f4759c09559848ea2da45e72df9720c63))

## [1.58.0](https://github.com/gravity-ui/charts/compare/v1.57.3...v1.58.0) (2026-08-27)


### Features

* add chart config declarations and JSON Schema ([#667](https://github.com/gravity-ui/charts/issues/667)) ([799c9b4](https://github.com/gravity-ui/charts/commit/799c9b476e7dca361f7ae37fa9bf2438f8d54db3))
* add gradient colors for line and area series ([#669](https://github.com/gravity-ui/charts/issues/669)) ([e0a5830](https://github.com/gravity-ui/charts/commit/e0a583016fe087158a463467b960db80cf5d84a5))
* add interpolation option for line series ([#668](https://github.com/gravity-ui/charts/issues/668)) ([e57fc55](https://github.com/gravity-ui/charts/commit/e57fc553b29f564b42d6cc2b6084411210f41b76))


### Bug Fixes

* **docs:** prevent publishing builds with missing assets ([#664](https://github.com/gravity-ui/charts/issues/664)) ([8d306bd](https://github.com/gravity-ui/charts/commit/8d306bdaaf26e8a5255dae28e763fb46eeb42ecd))

## [1.57.3](https://github.com/gravity-ui/charts/compare/v1.57.2...v1.57.3) (2026-08-12)


### Bug Fixes

* **pie:** labels overlaps with first label ([#659](https://github.com/gravity-ui/charts/issues/659)) ([2548350](https://github.com/gravity-ui/charts/commit/2548350fe38be57ae87c84942f9e23bf4dee80bc))

## [1.57.2](https://github.com/gravity-ui/charts/compare/v1.57.1...v1.57.2) (2026-08-05)


### Bug Fixes

* dataLabels stop for the rest of the circle after connector bend … ([#650](https://github.com/gravity-ui/charts/issues/650)) ([05badd4](https://github.com/gravity-ui/charts/commit/05badd4ef7698e61b0f112c80ef11617a2491546))
* **legend:** preserve series order for integer-like group IDs ([#653](https://github.com/gravity-ui/charts/issues/653)) ([33b6640](https://github.com/gravity-ui/charts/commit/33b66406fe3184de308404e4678db9b979980c9c))

## [1.57.1](https://github.com/gravity-ui/charts/compare/v1.57.0...v1.57.1) (2026-07-28)


### Bug Fixes

* **pie:** prevent segments from collapsing at specific chart sizes ([#651](https://github.com/gravity-ui/charts/issues/651)) ([712ee85](https://github.com/gravity-ui/charts/commit/712ee85712772a9d9e9c10256e14d5bc4501fc94))
* remove baseUrl, use relative imports ([#647](https://github.com/gravity-ui/charts/issues/647)) ([5eafce4](https://github.com/gravity-ui/charts/commit/5eafce4812f9b15c6770071add38f5dc60289eb9))

## [1.57.0](https://github.com/gravity-ui/charts/compare/v1.56.1...v1.57.0) (2026-07-15)


### Features

* improve agent docs ([#645](https://github.com/gravity-ui/charts/issues/645)) ([bbb8bfd](https://github.com/gravity-ui/charts/commit/bbb8bfd508185f71973a538a7968f7ed5e6970fe))

## [1.56.1](https://github.com/gravity-ui/charts/compare/v1.56.0...v1.56.1) (2026-06-16)


### Bug Fixes

* **scatter:** tooltip on logarithmic axis with zero values ([#639](https://github.com/gravity-ui/charts/issues/639)) ([381ecec](https://github.com/gravity-ui/charts/commit/381ecec2a74f5e80741072f64f20d6f344de2798))

## [1.56.0](https://github.com/gravity-ui/charts/compare/v1.55.2...v1.56.0) (2026-06-11)


### Features

* **funnel:** add per-segment opacity support ([#637](https://github.com/gravity-ui/charts/issues/637)) ([a3abdc7](https://github.com/gravity-ui/charts/commit/a3abdc72ce54ce0baa5187f67dea978a7717c2fe))

## [1.55.2](https://github.com/gravity-ui/charts/compare/v1.55.1...v1.55.2) (2026-06-11)


### Bug Fixes

* **funnel:** show tooltip in connector areas between segments ([#633](https://github.com/gravity-ui/charts/issues/633)) ([c813ac4](https://github.com/gravity-ui/charts/commit/c813ac496bc289f5572ed81882800db437c6fec1))

## [1.55.1](https://github.com/gravity-ui/charts/compare/v1.55.0...v1.55.1) (2026-06-05)


### Bug Fixes

* data labels no longer overlap across different series types ([#631](https://github.com/gravity-ui/charts/issues/631)) ([f0c889e](https://github.com/gravity-ui/charts/commit/f0c889ec73e1c07df94714aa2767ec4423c037a1))

## [1.55.0](https://github.com/gravity-ui/charts/compare/v1.54.0...v1.55.0) (2026-06-04)


### Features

* **funnel:** per-segment tooltip valueFormat ([#628](https://github.com/gravity-ui/charts/issues/628)) ([be2d9aa](https://github.com/gravity-ui/charts/commit/be2d9aa7466f9e6acbafa2186d4b174700a66f03))

## [1.54.0](https://github.com/gravity-ui/charts/compare/v1.53.3...v1.54.0) (2026-06-03)


### Features

* declarative tooltip row cells and per-series valueFormat ([#615](https://github.com/gravity-ui/charts/issues/615)) ([1b14382](https://github.com/gravity-ui/charts/commit/1b14382eea09d200ca2a550aeb4e2d1416be715c))
* **funnel:** support multiline data labels via preserveLineBreaks ([#625](https://github.com/gravity-ui/charts/issues/625)) ([11e5449](https://github.com/gravity-ui/charts/commit/11e5449a68c9ffbb4aed00e3a6d3aab2de7940de))

## [1.53.3](https://github.com/gravity-ui/charts/compare/v1.53.2...v1.53.3) (2026-06-01)


### Bug Fixes

* **bar-x:** percent stacking in split mode ([#622](https://github.com/gravity-ui/charts/issues/622)) ([4c7996a](https://github.com/gravity-ui/charts/commit/4c7996a31d733c5e554b995aefd5a218d5859954))

## [1.53.2](https://github.com/gravity-ui/charts/compare/v1.53.1...v1.53.2) (2026-05-26)


### Bug Fixes

* fix labels hidden when xAxis order is reversed ([#620](https://github.com/gravity-ui/charts/issues/620)) ([499c064](https://github.com/gravity-ui/charts/commit/499c064d96431a86210626f8dd4a8cbb09128951))

## [1.53.1](https://github.com/gravity-ui/charts/compare/v1.53.0...v1.53.1) (2026-05-25)


### Bug Fixes

* **tooltip:** hide tooltip on axis config update instead of crashing ([#618](https://github.com/gravity-ui/charts/issues/618)) ([761bfd1](https://github.com/gravity-ui/charts/commit/761bfd16093c3d25f9d2410f61abf5766c7a5d15))

## [1.53.0](https://github.com/gravity-ui/charts/compare/v1.52.1...v1.53.0) (2026-05-25)


### Features

* add tooltip z index prop ([#616](https://github.com/gravity-ui/charts/issues/616)) ([30af1b8](https://github.com/gravity-ui/charts/commit/30af1b80c4004e541d9022157a1a674bd6987d0b))

## [1.52.1](https://github.com/gravity-ui/charts/compare/v1.52.0...v1.52.1) (2026-05-15)


### Bug Fixes

* **area:** hide synthetic stack points from tooltip and data labels ([#614](https://github.com/gravity-ui/charts/issues/614)) ([deabc36](https://github.com/gravity-ui/charts/commit/deabc36bb5f37af396572e072198c2c4b2eef319))

## [1.52.0](https://github.com/gravity-ui/charts/compare/v1.51.8...v1.52.0) (2026-05-12)


### Features

* **funnel:** add label positioning controls — inside, reserveSpace ([#609](https://github.com/gravity-ui/charts/issues/609)) ([c954305](https://github.com/gravity-ui/charts/commit/c954305c575108a72061d1540634b97db78dc5f7))
* per-point tooltip and dataLabels overrides ([#612](https://github.com/gravity-ui/charts/issues/612)) ([b892ece](https://github.com/gravity-ui/charts/commit/b892ece6a46ff682251aeb00080973a0cade564e))

## [1.51.8](https://github.com/gravity-ui/charts/compare/v1.51.7...v1.51.8) (2026-05-07)


### Bug Fixes

* move plugin registration from entry point to Chart component ([#607](https://github.com/gravity-ui/charts/issues/607)) ([098aa0e](https://github.com/gravity-ui/charts/commit/098aa0ee39270f6069b6b85c8a74782320df331b))

## [1.51.7](https://github.com/gravity-ui/charts/compare/v1.51.6...v1.51.7) (2026-05-07)


### Bug Fixes

* add entry points to sideEffects to prevent tree-shaking of plugin registration ([#605](https://github.com/gravity-ui/charts/issues/605)) ([53d0fee](https://github.com/gravity-ui/charts/commit/53d0fee1389ffafeb09364c7e9c4e102c53dd5c2))

## [1.51.6](https://github.com/gravity-ui/charts/compare/v1.51.5...v1.51.6) (2026-05-07)


### Bug Fixes

* fix storybook ([#603](https://github.com/gravity-ui/charts/issues/603)) ([1107337](https://github.com/gravity-ui/charts/commit/110733773f316cd70fea674506ca08f0cd977c61))

## [1.51.5](https://github.com/gravity-ui/charts/compare/v1.51.4...v1.51.5) (2026-05-07)


### Bug Fixes

* bump version ([bb658a9](https://github.com/gravity-ui/charts/commit/bb658a98afa98e52e0933a4bc7b31ec656d93fa2))

## [1.51.4](https://github.com/gravity-ui/charts/compare/v1.51.3...v1.51.4) (2026-05-06)


### Bug Fixes

* correct sideEffects paths to prevent tree-shaking of plugin registration ([#599](https://github.com/gravity-ui/charts/issues/599)) ([9fb9541](https://github.com/gravity-ui/charts/commit/9fb954198ae31e5379f750ff24433e9a30afb285))

## [1.51.3](https://github.com/gravity-ui/charts/compare/v1.51.2...v1.51.3) (2026-05-06)


### Bug Fixes

* introduce plugin registry for series preparation ([#597](https://github.com/gravity-ui/charts/issues/597)) ([ff8c603](https://github.com/gravity-ui/charts/commit/ff8c603d97d35210b2e58d183016946e1b012b6b))

## [1.51.2](https://github.com/gravity-ui/charts/compare/v1.51.1...v1.51.2) (2026-05-06)


### Bug Fixes

* **funnel:** correct trapezoid connector behaviour and geometry ([#593](https://github.com/gravity-ui/charts/issues/593)) ([2b1359c](https://github.com/gravity-ui/charts/commit/2b1359cafe05c10a4216d1989f6d3d00c2fdfe6a))
* use ResizeObserver instead of window.resize for chart dimensions ([#596](https://github.com/gravity-ui/charts/issues/596)) ([6bf2c81](https://github.com/gravity-ui/charts/commit/6bf2c81d29f98ea852003d504d836ceb9e2a6c83))

## [1.51.1](https://github.com/gravity-ui/charts/compare/v1.51.0...v1.51.1) (2026-05-04)


### Bug Fixes

* **axis:** prevent logarithmic axis from collapsing to single tick on sub-decade ranges ([#591](https://github.com/gravity-ui/charts/issues/591)) ([b002aec](https://github.com/gravity-ui/charts/commit/b002aec849d448fd15159592f947fc263a2c05e7))

## [1.51.0](https://github.com/gravity-ui/charts/compare/v1.50.0...v1.51.0) (2026-04-29)


### Features

* **funnel:** add trapezoid segment shape ([#585](https://github.com/gravity-ui/charts/issues/585)) ([b88bb77](https://github.com/gravity-ui/charts/commit/b88bb776c464dbcca9d62122ab38b0a12b1dd97f))


### Bug Fixes

* **line:** render single point when startOnTick/endOnTick is enabled ([#589](https://github.com/gravity-ui/charts/issues/589)) ([8038039](https://github.com/gravity-ui/charts/commit/80380396ce0d03d0cf5081ad54e177c0d8a433af))

## [1.50.0](https://github.com/gravity-ui/charts/compare/v1.49.1...v1.50.0) (2026-04-27)


### Features

* **funnel:** support html data labels ([#583](https://github.com/gravity-ui/charts/issues/583)) ([c6b0fac](https://github.com/gravity-ui/charts/commit/c6b0faccdc8c041493d11897dc76c1b310ae8590))


### Bug Fixes

* **zoom:** correct stacked bar-x/bar-y/area rendering under xy zoom ([#582](https://github.com/gravity-ui/charts/issues/582)) ([7efde1b](https://github.com/gravity-ui/charts/commit/7efde1b7279caa2e6342a34f2d09afbb6386eaab))

## [1.49.1](https://github.com/gravity-ui/charts/compare/v1.49.0...v1.49.1) (2026-04-23)


### Bug Fixes

* **axis:** prevent left-boundary clamp from shifting rotated x-axis labels unevenly ([#575](https://github.com/gravity-ui/charts/issues/575)) ([7e4b695](https://github.com/gravity-ui/charts/commit/7e4b695c8c3be9795e5e27312f40bb2ba5a8e00e))

## [1.49.0](https://github.com/gravity-ui/charts/compare/v1.48.3...v1.49.0) (2026-04-23)


### Features

* **axis:** add lineVisible option and fix tick removal when domain line is hidden ([#572](https://github.com/gravity-ui/charts/issues/572)) ([f478f99](https://github.com/gravity-ui/charts/commit/f478f999ef478833d9b1eb829b9a7d7c886cb78d))
* **bar:** calculate barPadding as a fraction of per-bar slot width ([#573](https://github.com/gravity-ui/charts/issues/573)) ([54aa500](https://github.com/gravity-ui/charts/commit/54aa500e1946be59a5a6e36dc605ee09251ffaa5))
* **x-axis:** support dateTimeLabelFormats for datetime labels ([#560](https://github.com/gravity-ui/charts/issues/560)) ([9d57b7e](https://github.com/gravity-ui/charts/commit/9d57b7e8971c442411a5ba84e58b4db8f067dac1))
* **zoom:** add xy zoom support for bar-x series ([#571](https://github.com/gravity-ui/charts/issues/571)) ([2dc347d](https://github.com/gravity-ui/charts/commit/2dc347de6bf788d16af97cc61800200e406c6c6d))

## [1.48.3](https://github.com/gravity-ui/charts/compare/v1.48.2...v1.48.3) (2026-04-22)


### Bug Fixes

* correct axis maximum calculation when endOnTick is enabled ([#568](https://github.com/gravity-ui/charts/issues/568)) ([87e29a7](https://github.com/gravity-ui/charts/commit/87e29a702dc61d6236125a2a36c1b504b30cfb8e))

## [1.48.2](https://github.com/gravity-ui/charts/compare/v1.48.1...v1.48.2) (2026-04-20)


### Bug Fixes

* prevent X-axis edge tick labels from overflowing into chart margins ([#565](https://github.com/gravity-ui/charts/issues/565)) ([788b1ab](https://github.com/gravity-ui/charts/commit/788b1abce849a5beb2f636839c4d95fac0862cbe))
* update tooltip position on CSS transition/animation end ([#567](https://github.com/gravity-ui/charts/issues/567)) ([6711716](https://github.com/gravity-ui/charts/commit/67117162e7dd479e9544c1071b7a7054313b0cc7))

## [1.48.1](https://github.com/gravity-ui/charts/compare/v1.48.0...v1.48.1) (2026-04-20)


### Bug Fixes

* fix uneven grid step across month boundary ([#563](https://github.com/gravity-ui/charts/issues/563)) ([01e8ab6](https://github.com/gravity-ui/charts/commit/01e8ab6c7e86dda39fa07b0e32b3980e6c5d4cb8))

## [1.48.0](https://github.com/gravity-ui/charts/compare/v1.47.0...v1.48.0) (2026-04-15)


### Features

* **plot-bands:** add `size` and `align` for constrained-extent bands ([#557](https://github.com/gravity-ui/charts/issues/557)) ([a2d274c](https://github.com/gravity-ui/charts/commit/a2d274ccd21a9a0f1c095817eeaa2c340d5ce887))
* **scatter:** add dataLabels to scatter series ([#554](https://github.com/gravity-ui/charts/issues/554)) ([ac96229](https://github.com/gravity-ui/charts/commit/ac96229ad75d27d8a1eecaabca51874133684de8))

## [1.47.0](https://github.com/gravity-ui/charts/compare/v1.46.1...v1.47.0) (2026-04-14)


### Features

* **format-number:** add declarative `units` option for custom unit scales ([#550](https://github.com/gravity-ui/charts/issues/550)) ([b6a7888](https://github.com/gravity-ui/charts/commit/b6a788835fc3a2c01fd32e45e00e46a9f0179c2f))
* **tooltip:** support custom formatter function in valueFormat ([#549](https://github.com/gravity-ui/charts/issues/549)) ([a4e61d1](https://github.com/gravity-ui/charts/commit/a4e61d1bbc9b5a54d1724187f8cd43387a7e1ddf))


### Bug Fixes

* axis type change should reset range slider state ([#551](https://github.com/gravity-ui/charts/issues/551)) ([42222a4](https://github.com/gravity-ui/charts/commit/42222a4abb3c96a52fd60f1202cb25a39639887e))
* **line,area:** hide points outside user-defined y-axis range ([#547](https://github.com/gravity-ui/charts/issues/547)) ([5ec39bc](https://github.com/gravity-ui/charts/commit/5ec39bc18a778cf689fd6648f02782667119de4f))

## [1.46.1](https://github.com/gravity-ui/charts/compare/v1.46.0...v1.46.1) (2026-04-08)


### Bug Fixes

* render bar-x and area on logarithmic axis with zero or decade-aligned values ([#545](https://github.com/gravity-ui/charts/issues/545)) ([b520b31](https://github.com/gravity-ui/charts/commit/b520b314a107e09d336449c62528b2c890aeada9))

## [1.46.0](https://github.com/gravity-ui/charts/compare/v1.45.0...v1.46.0) (2026-04-03)


### Features

* **title:** support HTML rendering for chart title ([#537](https://github.com/gravity-ui/charts/issues/537)) ([ffeb28d](https://github.com/gravity-ui/charts/commit/ffeb28dd8614d4ebdd76fe603cc44596f90a71cf))


### Bug Fixes

* **line:** revert hover marker to show on all selected series ([#540](https://github.com/gravity-ui/charts/issues/540)) ([4d05e8c](https://github.com/gravity-ui/charts/commit/4d05e8c237318321665ee28cea8cadc9d9a42584))

## [1.45.0](https://github.com/gravity-ui/charts/compare/v1.44.0...v1.45.0) (2026-04-02)


### Features

* add point annotations for line, area, and bar-x series ([#536](https://github.com/gravity-ui/charts/issues/536)) ([11306ce](https://github.com/gravity-ui/charts/commit/11306ce2232e5030b48748c5586ec9fdaf8da0ef))


### Bug Fixes

* **line:** show hover marker on geometrically closest series ([#534](https://github.com/gravity-ui/charts/issues/534)) ([7b592f0](https://github.com/gravity-ui/charts/commit/7b592f0aa2db579b7474f958151bbd61ab23f004))

## [1.44.0](https://github.com/gravity-ui/charts/compare/v1.43.1...v1.44.0) (2026-03-31)


### Features

* add x-range series ([#510](https://github.com/gravity-ui/charts/issues/510)) ([927b36d](https://github.com/gravity-ui/charts/commit/927b36ddf1185909ee965ddd9547511fa2769f79))


### Bug Fixes

* **bar-x:** fix stacking normal with logarithmic Y-axis ([#530](https://github.com/gravity-ui/charts/issues/530)) ([aa45cc8](https://github.com/gravity-ui/charts/commit/aa45cc80aaadd699a15b6f4dfcd9ad3efd118caf))
* correct stacking area behavior with nullMode and uneven x distribution ([#529](https://github.com/gravity-ui/charts/issues/529)) ([1edf353](https://github.com/gravity-ui/charts/commit/1edf35373b4b844c2abd810a8a8d34470715178c))
* legend breaks when series names don't fit in available width  ([#531](https://github.com/gravity-ui/charts/issues/531)) ([ca1ffda](https://github.com/gravity-ui/charts/commit/ca1ffda6ab0c806e250ad90edf5c8665622c52d1))

## [1.43.1](https://github.com/gravity-ui/charts/compare/v1.43.0...v1.43.1) (2026-03-31)


### Bug Fixes

* preserve layer order for line series mixed with other series types ([#526](https://github.com/gravity-ui/charts/issues/526)) ([ad87cf5](https://github.com/gravity-ui/charts/commit/ad87cf56499574d746ff84ddacbf7dff4c77778f))
* respect chart margins in title positioning and wrapping ([#527](https://github.com/gravity-ui/charts/issues/527)) ([29e190b](https://github.com/gravity-ui/charts/commit/29e190b0a5c8324881208cbab952ffa0394723d5))
* use Pointer Events API to detect input type instead of static touch detection ([#524](https://github.com/gravity-ui/charts/issues/524)) ([121c204](https://github.com/gravity-ui/charts/commit/121c204d2cf7e442a2cb0ff34da40b9b704fed4b))

## [1.43.0](https://github.com/gravity-ui/charts/compare/v1.42.4...v1.43.0) (2026-03-30)


### Features

* add configurable hoverThreshold to AxisPlotLine ([#523](https://github.com/gravity-ui/charts/issues/523)) ([504820f](https://github.com/gravity-ui/charts/commit/504820f71c166bb6a9adcb3ec2816eb6aec99582))
* add multiline title support with configurable margin ([#520](https://github.com/gravity-ui/charts/issues/520)) ([d16002d](https://github.com/gravity-ui/charts/commit/d16002dfca6bbc5b954b9df37336e689c434abcc))
* add plotShapes ([#518](https://github.com/gravity-ui/charts/issues/518)) ([d01e506](https://github.com/gravity-ui/charts/commit/d01e5062faadd96cc8cdacfc9f2274937411d6d1))


### Bug Fixes

* fix bar-x series with logarithmic y-axis ([#522](https://github.com/gravity-ui/charts/issues/522)) ([8cea048](https://github.com/gravity-ui/charts/commit/8cea0481d2ac4dd3bdfc5a52a288076b9d5622cc))

## [1.42.4](https://github.com/gravity-ui/charts/compare/v1.42.3...v1.42.4) (2026-03-27)


### Bug Fixes

* replace deprecated SVG dominant-baseline values for cross-browser compatibility ([#514](https://github.com/gravity-ui/charts/issues/514)) ([ba4946a](https://github.com/gravity-ui/charts/commit/ba4946a9a3682b128c4facdd0f8f9c541bf4f2f2))

## [1.42.3](https://github.com/gravity-ui/charts/compare/v1.42.2...v1.42.3) (2026-03-27)


### Bug Fixes

* render tooltip value via dangerouslySetInnerHTML to support HTML in valueFormat prefix ([#512](https://github.com/gravity-ui/charts/issues/512)) ([f97e2e3](https://github.com/gravity-ui/charts/commit/f97e2e3701d487111a8cf3cebb4bb56e0ab1b8fa))
* support Ctrl+click for multi-select on Windows ([#513](https://github.com/gravity-ui/charts/issues/513)) ([39ac863](https://github.com/gravity-ui/charts/commit/39ac863154a068bae84bcd10bb035487d3d3f4fb))

## [1.42.2](https://github.com/gravity-ui/charts/compare/v1.42.1...v1.42.2) (2026-03-24)


### Bug Fixes

* fix alias ([#508](https://github.com/gravity-ui/charts/issues/508)) ([728e5b8](https://github.com/gravity-ui/charts/commit/728e5b806282ec72c40b137518ac46e86aa9b2cd))

## [1.42.1](https://github.com/gravity-ui/charts/compare/v1.42.0...v1.42.1) (2026-03-24)


### Bug Fixes

* fix the display of selected points in the tooltip ([#506](https://github.com/gravity-ui/charts/issues/506)) ([76df978](https://github.com/gravity-ui/charts/commit/76df978704f9710de1ba7566496020b160e8cc7e))

## [1.42.0](https://github.com/gravity-ui/charts/compare/v1.41.2...v1.42.0) (2026-03-20)


### Features

* **tooltip:** add dateTimeLabelFormats merged with default date formats ([#500](https://github.com/gravity-ui/charts/issues/500)) ([90cc586](https://github.com/gravity-ui/charts/commit/90cc5861dd2940a91928283c344bdebb8e19a00b))

## [1.41.2](https://github.com/gravity-ui/charts/compare/v1.41.1...v1.41.2) (2026-03-19)


### Bug Fixes

* dispatch synthetic pointermove event to svg element on default state hover ([#499](https://github.com/gravity-ui/charts/issues/499)) ([20df086](https://github.com/gravity-ui/charts/commit/20df08643ef6df0afcce6673e8a2057a96d75f18))
* **Range slider:** hide legend-deactivated series from range slider ([#496](https://github.com/gravity-ui/charts/issues/496)) ([46239c1](https://github.com/gravity-ui/charts/commit/46239c170075300f30d57bea6c818a327fe88713))

## [1.41.1](https://github.com/gravity-ui/charts/compare/v1.41.0...v1.41.1) (2026-03-18)


### Bug Fixes

* fix percent stacking area with null values ([#497](https://github.com/gravity-ui/charts/issues/497)) ([b5224bb](https://github.com/gravity-ui/charts/commit/b5224bb765c023f6fbd23a7846df19d1913351c5))
* fix x-axis labels with rotation 90 overlapping range slider ([#494](https://github.com/gravity-ui/charts/issues/494)) ([2290d24](https://github.com/gravity-ui/charts/commit/2290d240bef5b8a75b6394c75c41e7b2edb9a592))

## [1.41.0](https://github.com/gravity-ui/charts/compare/v1.40.0...v1.41.0) (2026-03-16)


### Features

* add immediate option to reflow ([#485](https://github.com/gravity-ui/charts/issues/485)) ([71255ca](https://github.com/gravity-ui/charts/commit/71255cacbfa3f144b6ee00c62d78cce4ec4a62d9))
* **tooltip:** switch row layout from flex to table ([#487](https://github.com/gravity-ui/charts/issues/487)) ([36a19ae](https://github.com/gravity-ui/charts/commit/36a19aea802a69caa01c02804a5333f4d0b1c00e))


### Bug Fixes

* fix negative radius error for bar-x percent stacking chart ([#492](https://github.com/gravity-ui/charts/issues/492)) ([9e49de1](https://github.com/gravity-ui/charts/commit/9e49de1928db3ded519c67395e08e4eb496bc110))

## [1.40.0](https://github.com/gravity-ui/charts/compare/v1.39.1...v1.40.0) (2026-03-13)


### Features

* **tooltip:** add sort option for tooltip rows ([#481](https://github.com/gravity-ui/charts/issues/481)) ([1b6b393](https://github.com/gravity-ui/charts/commit/1b6b3936bc454443afd172197c5d1c338ec5e573))


### Bug Fixes

* fix displaying the stacked area chart with the range slider enabled ([#482](https://github.com/gravity-ui/charts/issues/482)) ([18e37f6](https://github.com/gravity-ui/charts/commit/18e37f6e3f03b25a7b4968573abf6ac7a1be8cc5))
* percent stacking bar-x with small height ([#484](https://github.com/gravity-ui/charts/issues/484)) ([06a9c63](https://github.com/gravity-ui/charts/commit/06a9c63e2d4b056067f000309882db8d4fdbd76d))

## [1.39.1](https://github.com/gravity-ui/charts/compare/v1.39.0...v1.39.1) (2026-03-12)


### Bug Fixes

* **crosshair:** correct position for category axis with numeric indices ([e586d89](https://github.com/gravity-ui/charts/commit/e586d89cd942a8be19890140013a6958ca181664))
* **crosshair:** correct position for category axis with numeric indices ([#480](https://github.com/gravity-ui/charts/issues/480)) ([aef129d](https://github.com/gravity-ui/charts/commit/aef129d89eb5c35c90791daf6609230aa06adb20))

## [1.39.0](https://github.com/gravity-ui/charts/compare/v1.38.7...v1.39.0) (2026-03-12)


### Features

* **chart:** add defaultState.hoveredPosition for initial hover on first render ([#475](https://github.com/gravity-ui/charts/issues/475)) ([9366ba3](https://github.com/gravity-ui/charts/commit/9366ba3bff1b62b74b43786b5a856a122c563624))

## [1.38.7](https://github.com/gravity-ui/charts/compare/v1.38.6...v1.38.7) (2026-03-11)


### Bug Fixes

* refactor useChartInnerProps ([#473](https://github.com/gravity-ui/charts/issues/473)) ([e4a09f2](https://github.com/gravity-ui/charts/commit/e4a09f2d9542cacf327e42c12fba04e9524a6416))

## [1.38.6](https://github.com/gravity-ui/charts/compare/v1.38.5...v1.38.6) (2026-03-11)


### Bug Fixes

* fix the display of a blank screen instead of a chart ([#471](https://github.com/gravity-ui/charts/issues/471)) ([0ef8bd3](https://github.com/gravity-ui/charts/commit/0ef8bd3366c8a643b6dd1a51f75da471adc4246f))

## [1.38.5](https://github.com/gravity-ui/charts/compare/v1.38.4...v1.38.5) (2026-03-10)


### Bug Fixes

* resolve async legend race condition causing blank chart on load ([#470](https://github.com/gravity-ui/charts/issues/470)) ([86756dc](https://github.com/gravity-ui/charts/commit/86756dcdce4b4626ec24f45b2b61453bebeed5d1))
* show all series in grouped bar-x tooltip and highlight the hovered one ([#468](https://github.com/gravity-ui/charts/issues/468)) ([ab7ca49](https://github.com/gravity-ui/charts/commit/ab7ca4958f62a06d68336479d2fd6d80f98c3f51))

## [1.38.4](https://github.com/gravity-ui/charts/compare/v1.38.3...v1.38.4) (2026-03-08)


### Bug Fixes

* resolve chart white screen by adding legendConfig readiness check ([#464](https://github.com/gravity-ui/charts/issues/464)) ([f380798](https://github.com/gravity-ui/charts/commit/f380798b09d6f263e8e4e3cb814abf956622e644))

## [1.38.3](https://github.com/gravity-ui/charts/compare/v1.38.2...v1.38.3) (2026-03-07)


### Bug Fixes

* fix chart infinite re-render loop (React 17) ([#460](https://github.com/gravity-ui/charts/issues/460)) ([a65a76b](https://github.com/gravity-ui/charts/commit/a65a76b03450c2add3f767f9dba35c017e4764db))


### Performance Improvements

* replace O(N) tooltip row measurement with O(1) scrollHeight ratio ([#459](https://github.com/gravity-ui/charts/issues/459)) ([406016d](https://github.com/gravity-ui/charts/commit/406016d04885a502faed5a1eb3a254fbd2384e38))

## [1.38.2](https://github.com/gravity-ui/charts/compare/v1.38.1...v1.38.2) (2026-03-06)


### Bug Fixes

* fix the lag in legend display when switching series visibility ([#457](https://github.com/gravity-ui/charts/issues/457)) ([c532ea8](https://github.com/gravity-ui/charts/commit/c532ea88572cc6c53243c8f89982b08649c7f8d4))
* hide tick marks and Y axis labels when axis visible is false ([#455](https://github.com/gravity-ui/charts/issues/455)) ([ad5a503](https://github.com/gravity-ui/charts/commit/ad5a503ecf21c94815e13f9fde655a9a5ad26fa4))

## [1.38.1](https://github.com/gravity-ui/charts/compare/v1.38.0...v1.38.1) (2026-03-06)


### Bug Fixes

* correct the calculation of the size of legend symbols ([#451](https://github.com/gravity-ui/charts/issues/451)) ([20fd3bd](https://github.com/gravity-ui/charts/commit/20fd3bd005770b0dd84624588cf2b33ec0fb608e))

## [1.38.0](https://github.com/gravity-ui/charts/compare/v1.37.2...v1.38.0) (2026-03-05)


### Features

* export getDefaultTooltipHeaderFormat ([#447](https://github.com/gravity-ui/charts/issues/447)) ([2ff675d](https://github.com/gravity-ui/charts/commit/2ff675d2b69a58cf5e11e4d1046348940cf7767c))


### Bug Fixes

* improve performance ([#449](https://github.com/gravity-ui/charts/issues/449)) ([4909901](https://github.com/gravity-ui/charts/commit/49099012f3c8835475b1e9a17713e70e974588c6))

## [1.37.2](https://github.com/gravity-ui/charts/compare/v1.37.1...v1.37.2) (2026-03-05)


### Bug Fixes

* improve performance (legend rendering) ([#440](https://github.com/gravity-ui/charts/issues/440)) ([ef015a7](https://github.com/gravity-ui/charts/commit/ef015a7f39fcc8d76347021f89cdc46fa7b77e7e))

## [1.37.1](https://github.com/gravity-ui/charts/compare/v1.37.0...v1.37.1) (2026-03-04)


### Bug Fixes

* bump version to 1.37.1 ([#438](https://github.com/gravity-ui/charts/issues/438)) ([eed8ecb](https://github.com/gravity-ui/charts/commit/eed8ecbfbd3708e45e94f930057ada58e0f02fc6))

## [1.37.0](https://github.com/gravity-ui/charts/compare/v1.36.0...v1.37.0) (2026-03-04)


### Features

* **tooltip:** pass headerFormat to tooltip renderer args ([#436](https://github.com/gravity-ui/charts/issues/436)) ([bc90707](https://github.com/gravity-ui/charts/commit/bc90707c5d805c8686b90f09880630059d0f9934))

## [1.36.0](https://github.com/gravity-ui/charts/compare/v1.35.2...v1.36.0) (2026-03-04)


### Features

* **axis:** add tickMarks configuration for X and Y axes ([#433](https://github.com/gravity-ui/charts/issues/433)) ([7295766](https://github.com/gravity-ui/charts/commit/7295766db5f3e7fd5aaf00c8d1c5a7f53c8a4137))
* smart datetime axis labels for sub-day intervals ([#430](https://github.com/gravity-ui/charts/issues/430)) ([6d36a71](https://github.com/gravity-ui/charts/commit/6d36a71ab8ab578c636eb0c4e6fae819c4d2b21c))
* support custom data on plot lines/bands and expose hovered plots in tooltip renderer ([#432](https://github.com/gravity-ui/charts/issues/432)) ([68c7fe3](https://github.com/gravity-ui/charts/commit/68c7fe3aed477745d3c393a151249e6562a18f61))


### Bug Fixes

* fix axis title and labels position (safari) ([#434](https://github.com/gravity-ui/charts/issues/434)) ([27b29d8](https://github.com/gravity-ui/charts/commit/27b29d81d0c623b96ed61e496e9f178800ba795e))
* truncate long series names in tooltip rows ([#435](https://github.com/gravity-ui/charts/issues/435)) ([977eb6c](https://github.com/gravity-ui/charts/commit/977eb6c41cee26de87222e7838671fc6804be60c))

## [1.35.2](https://github.com/gravity-ui/charts/compare/v1.35.1...v1.35.2) (2026-03-03)


### Bug Fixes

* fix font weight and color in axis title ([#429](https://github.com/gravity-ui/charts/issues/429)) ([fe4e3ae](https://github.com/gravity-ui/charts/commit/fe4e3ae05783e64536c29ff500a4eb9703b50bfc))
* for the datetime axis, week ticks should start on Monday ([#427](https://github.com/gravity-ui/charts/issues/427)) ([e6f3c95](https://github.com/gravity-ui/charts/commit/e6f3c954dd043e4835079e78d0a28c3ea1936829))

## [1.35.1](https://github.com/gravity-ui/charts/compare/v1.35.0...v1.35.1) (2026-03-02)


### Bug Fixes

* fix bar width for bar-x in split ([#426](https://github.com/gravity-ui/charts/issues/426)) ([ce199c9](https://github.com/gravity-ui/charts/commit/ce199c951aa0e701b85c2f6285bfec3fbe3f2cc0))
* render line/area markers lazily on hover ([#423](https://github.com/gravity-ui/charts/issues/423)) ([2cbbb3e](https://github.com/gravity-ui/charts/commit/2cbbb3e874bd597f297dd2d507793af902532137))

## [1.35.0](https://github.com/gravity-ui/charts/compare/v1.34.10...v1.35.0) (2026-02-26)


### Features

* **bar-x:** improve dataSorting setting for set stack data in reverse order ([#421](https://github.com/gravity-ui/charts/issues/421)) ([a7e1292](https://github.com/gravity-ui/charts/commit/a7e129251bb22ebea251bb8d86210aa8c7c7f8b6))

## [1.34.10](https://github.com/gravity-ui/charts/compare/v1.34.9...v1.34.10) (2026-02-25)


### Bug Fixes

* improve performance and layout for long category labels ([#419](https://github.com/gravity-ui/charts/issues/419)) ([7ae952f](https://github.com/gravity-ui/charts/commit/7ae952ffb98f46cf8ac6019fef378dc0bc226af6))

## [1.34.9](https://github.com/gravity-ui/charts/compare/v1.34.8...v1.34.9) (2026-02-21)


### Bug Fixes

* fix default legend visibility for multiple series ([#418](https://github.com/gravity-ui/charts/issues/418)) ([2204723](https://github.com/gravity-ui/charts/commit/2204723dbeb61a9a1cd4ba552d43e4c97cb19e46))
* fix x-axis multiline title ([#415](https://github.com/gravity-ui/charts/issues/415)) ([787f38f](https://github.com/gravity-ui/charts/commit/787f38fcd9663df28be4d6996064cabb8d0fd62d))
* rework range-slider data filtration logic ([#417](https://github.com/gravity-ui/charts/issues/417)) ([c2cac6d](https://github.com/gravity-ui/charts/commit/c2cac6d9c8701fcfe220621ab50ba680f2d18bed))

## [1.34.8](https://github.com/gravity-ui/charts/compare/v1.34.7...v1.34.8) (2026-02-20)


### Bug Fixes

* fix incorrect behavior min/max if all values equals (line) ([#411](https://github.com/gravity-ui/charts/issues/411)) ([bc5bf75](https://github.com/gravity-ui/charts/commit/bc5bf75af51e5142b99b6b3a7cc71ae96e122ab1))
* for series of different types, need to choose the only closest value ([#412](https://github.com/gravity-ui/charts/issues/412)) ([417a55f](https://github.com/gravity-ui/charts/commit/417a55f14427ec25203bee4ba80e421d0e6c0d6b))
* hide data labels for out-of-bounds points when axis min/max is set (area, bar-x, line) ([#408](https://github.com/gravity-ui/charts/issues/408)) ([85028f0](https://github.com/gravity-ui/charts/commit/85028f08edbae835a26b7fbb84d65872f473d0d8))
* overlapping html labels should not be displayed ([#410](https://github.com/gravity-ui/charts/issues/410)) ([3b63c4a](https://github.com/gravity-ui/charts/commit/3b63c4af5be7328977736af983a8e000143da6a3))

## [1.34.7](https://github.com/gravity-ui/charts/compare/v1.34.6...v1.34.7) (2026-02-19)


### Bug Fixes

* the number formatter  should be used only for numbers ([#406](https://github.com/gravity-ui/charts/issues/406)) ([7bcc6be](https://github.com/gravity-ui/charts/commit/7bcc6beaaeb2051f2975f31e62f392138abab4be))

## [1.34.6](https://github.com/gravity-ui/charts/compare/v1.34.5...v1.34.6) (2026-02-19)


### Bug Fixes

* fix html dataLabels position for line chart ([#404](https://github.com/gravity-ui/charts/issues/404)) ([61e428a](https://github.com/gravity-ui/charts/commit/61e428a0b97aca7fd0860cb063dea6c6b7fa2754))

## [1.34.5](https://github.com/gravity-ui/charts/compare/v1.34.4...v1.34.5) (2026-02-17)


### Bug Fixes

* fix area stacking data labels positioning ([#402](https://github.com/gravity-ui/charts/issues/402)) ([957876d](https://github.com/gravity-ui/charts/commit/957876db7054ec80b533bc0825f0cdd960d9ae8c))

## [1.34.4](https://github.com/gravity-ui/charts/compare/v1.34.3...v1.34.4) (2026-02-13)


### Bug Fixes

* an empty string as the value of the data label ([#400](https://github.com/gravity-ui/charts/issues/400)) ([22024cd](https://github.com/gravity-ui/charts/commit/22024cd79dc30f566497592398e8b6977c481710))

## [1.34.3](https://github.com/gravity-ui/charts/compare/v1.34.2...v1.34.3) (2026-02-12)


### Bug Fixes

* enhance datetime x-axis label handling ([#398](https://github.com/gravity-ui/charts/issues/398)) ([4a00759](https://github.com/gravity-ui/charts/commit/4a00759a82ccea7af9dcdd86846fccbf28dbdac7))

## [1.34.2](https://github.com/gravity-ui/charts/compare/v1.34.1...v1.34.2) (2026-02-10)


### Bug Fixes

* fire onReady callback when all series are initially hidden ([#392](https://github.com/gravity-ui/charts/issues/392)) ([21b7cac](https://github.com/gravity-ui/charts/commit/21b7cac7339867cbc6af23dce486ac3e41c6a085))
* fix area chart with null values in stack ([#393](https://github.com/gravity-ui/charts/issues/393)) ([84c0e64](https://github.com/gravity-ui/charts/commit/84c0e64d3a2f6552c98b2d5c27c05ee2b784ff62))
* fix multiple series order rendering ([#389](https://github.com/gravity-ui/charts/issues/389)) ([171893a](https://github.com/gravity-ui/charts/commit/171893a5d62f3f04a13eaa7afb5de667a947301c))
* limit default x-axis ticks count to actual data points when fewer than d3 default ([#394](https://github.com/gravity-ui/charts/issues/394)) ([fa5f4cd](https://github.com/gravity-ui/charts/commit/fa5f4cda1fd71ae3577fbc700ea1c5d69ee2b946))
* process series in reverse order for correct stacking in area data preparation ([#390](https://github.com/gravity-ui/charts/issues/390)) ([839e71c](https://github.com/gravity-ui/charts/commit/839e71c7bffdfee170471b753f0ec8230327f214))

## [1.34.1](https://github.com/gravity-ui/charts/compare/v1.34.0...v1.34.1) (2026-01-29)


### Bug Fixes

* fix vertical clipping path handling for line series ([#387](https://github.com/gravity-ui/charts/issues/387)) ([ff5a73c](https://github.com/gravity-ui/charts/commit/ff5a73cdeac53411c00b31bf40e0f2b3e4a6b72e))
* properly restore range slider state ([#384](https://github.com/gravity-ui/charts/issues/384)) ([b8a4961](https://github.com/gravity-ui/charts/commit/b8a49619ab22aac298f5aff5185ca09e24c7d01b))

## [1.34.0](https://github.com/gravity-ui/charts/compare/v1.33.0...v1.34.0) (2026-01-28)


### Features

* support tooltip.rowRenderer with HTML ([#380](https://github.com/gravity-ui/charts/issues/380)) ([2eccae4](https://github.com/gravity-ui/charts/commit/2eccae45a08722b8628c35a249d824f23954c1b1))


### Bug Fixes

* display bars with empty string category values ([#382](https://github.com/gravity-ui/charts/issues/382)) ([b315c93](https://github.com/gravity-ui/charts/commit/b315c93f3607b489ad7c8ab95fcb8bb481883123))
* fix dual axes ticks sync ([#383](https://github.com/gravity-ui/charts/issues/383)) ([6ef84cf](https://github.com/gravity-ui/charts/commit/6ef84cfc1f4260217be65fe1fa11ed3bac220c9e))

## [1.33.0](https://github.com/gravity-ui/charts/compare/v1.32.1...v1.33.0) (2026-01-23)


### Features

* add startOnTick and endOnTick options for axis ([#371](https://github.com/gravity-ui/charts/issues/371)) ([fc5418a](https://github.com/gravity-ui/charts/commit/fc5418a988a719524fcd45ff8f14dc0f4d111cb5))


### Bug Fixes

* fix area chart with stacking positive and negative values ([#376](https://github.com/gravity-ui/charts/issues/376)) ([f6b47f1](https://github.com/gravity-ui/charts/commit/f6b47f1b45383c15ac50e6be4b1d9e2e9b12c12a))
* sync primary and secondary axes ticks ([#367](https://github.com/gravity-ui/charts/issues/367)) ([2c24599](https://github.com/gravity-ui/charts/commit/2c245991bfe562398986f7e78ec693f992c321db))

## [1.32.1](https://github.com/gravity-ui/charts/compare/v1.32.0...v1.32.1) (2026-01-21)


### Bug Fixes

* fix bar-y chart with stacking positive and negative values ([#374](https://github.com/gravity-ui/charts/issues/374)) ([65ef4eb](https://github.com/gravity-ui/charts/commit/65ef4ebd4cbe235677abc3b536f43f8937b7efe6))

## [1.32.0](https://github.com/gravity-ui/charts/compare/v1.31.0...v1.32.0) (2026-01-20)


### Features

* add linejoin setting for line series ([#372](https://github.com/gravity-ui/charts/issues/372)) ([f6c591a](https://github.com/gravity-ui/charts/commit/f6c591a4da7218afdcad507c56e15c8fb835dcd2))
* add onReady chart prop ([#370](https://github.com/gravity-ui/charts/issues/370)) ([2a797ed](https://github.com/gravity-ui/charts/commit/2a797ed97d5ca80a310725598bb23feb79e64d3b))


### Bug Fixes

* fix bar-x chart with stacking positive and negative values ([#368](https://github.com/gravity-ui/charts/issues/368)) ([ab80386](https://github.com/gravity-ui/charts/commit/ab803865aac0c12c2cc5576e62f10d34790df568))
* hide data labels for rangeSlider ([#373](https://github.com/gravity-ui/charts/issues/373)) ([ea5b41f](https://github.com/gravity-ui/charts/commit/ea5b41fdcf96f9d560320fa13ad912bf3ac97d46))

## [1.31.0](https://github.com/gravity-ui/charts/compare/v1.30.1...v1.31.0) (2026-01-19)


### Features

* add plot band/line label qa ([#365](https://github.com/gravity-ui/charts/issues/365)) ([3d682c2](https://github.com/gravity-ui/charts/commit/3d682c2866880c71ddee253d0fa9ec39848cd440))

## [1.30.1](https://github.com/gravity-ui/charts/compare/v1.30.0...v1.30.1) (2026-01-14)


### Bug Fixes

* fix x-axis plot bands and plot lines position ([#362](https://github.com/gravity-ui/charts/issues/362)) ([c43045b](https://github.com/gravity-ui/charts/commit/c43045b52b50cf009fa6899ca64b8040b55d0591))
* line series tooltip color icon ([#360](https://github.com/gravity-ui/charts/issues/360)) ([8287487](https://github.com/gravity-ui/charts/commit/828748756e3ed0c92714167b13675555cf63fa8d))

## [1.30.0](https://github.com/gravity-ui/charts/compare/v1.29.0...v1.30.0) (2026-01-13)


### Features

* add tooltip.enabled setting for series ([#358](https://github.com/gravity-ui/charts/issues/358)) ([f90a1f9](https://github.com/gravity-ui/charts/commit/f90a1f98979f6d8d71c47c1a43e7abd02729c760))


### Bug Fixes

* fix offset datetime axis in case of min-max usage ([#354](https://github.com/gravity-ui/charts/issues/354)) ([e6a8b33](https://github.com/gravity-ui/charts/commit/e6a8b331c64725400be428cf5a18be3a23266859))

## [1.29.0](https://github.com/gravity-ui/charts/compare/v1.28.2...v1.29.0) (2026-01-12)


### Features

* allow line series to redefine styles for their representation in the range slider ([#343](https://github.com/gravity-ui/charts/issues/343)) ([04ec102](https://github.com/gravity-ui/charts/commit/04ec10258deef6dbb0b84c1824bd56672ec1d2cc))
* **Legend:** add property `verticalAlign` to legend config ([#339](https://github.com/gravity-ui/charts/issues/339)) ([e369d7f](https://github.com/gravity-ui/charts/commit/e369d7f416b9588b7734ad01a0f035760c45aede))


### Bug Fixes

* fix dataLabels with escaped characters ([#350](https://github.com/gravity-ui/charts/issues/350)) ([4c31185](https://github.com/gravity-ui/charts/commit/4c311852eac4e9449ed1c8ec2e1e985180d2160c))

## [1.28.2](https://github.com/gravity-ui/charts/compare/v1.28.1...v1.28.2) (2025-12-26)


### Bug Fixes

* bar-y with a logarithmic x-axis ([#344](https://github.com/gravity-ui/charts/issues/344)) ([92b7c95](https://github.com/gravity-ui/charts/commit/92b7c95f30cca28e2a5200e2c1efba52eea8e2a6))

## [1.28.1](https://github.com/gravity-ui/charts/compare/v1.28.0...v1.28.1) (2025-12-25)


### Bug Fixes

* add validation for missing or empty categories in category axes ([#341](https://github.com/gravity-ui/charts/issues/341)) ([9bfc8f8](https://github.com/gravity-ui/charts/commit/9bfc8f8171ee0a0e60055b96f208425c52053cf2))
* filter x and y axis plot lines that fall outside chart bounds ([#338](https://github.com/gravity-ui/charts/issues/338)) ([c2daa4b](https://github.com/gravity-ui/charts/commit/c2daa4bded5f8633b6120ab202a343dffebf651a))
* prevent negative plot band width/height ([#336](https://github.com/gravity-ui/charts/issues/336)) ([c2e670c](https://github.com/gravity-ui/charts/commit/c2e670c6b819c9ae58e6d2d52acd3af86651caa5))
* support null values for plot bands range ([#337](https://github.com/gravity-ui/charts/issues/337)) ([3200758](https://github.com/gravity-ui/charts/commit/32007589ca059c03855ccbb2f75ad08c11279c17))

## [1.28.0](https://github.com/gravity-ui/charts/compare/v1.27.5...v1.28.0) (2025-12-23)


### Features

* support -Infinity / Infinity for plot bands range values ([#333](https://github.com/gravity-ui/charts/issues/333)) ([1a81092](https://github.com/gravity-ui/charts/commit/1a810926332de07afdb9f8d1ae71773cce11981e))


### Bug Fixes

* ensure proper cleanup of axis plot bands and lines ([#334](https://github.com/gravity-ui/charts/issues/334)) ([3490a2b](https://github.com/gravity-ui/charts/commit/3490a2bad4d3567e0c0571dfbcaa60e37c2a6195))

## [1.27.5](https://github.com/gravity-ui/charts/compare/v1.27.4...v1.27.5) (2025-12-20)


### Bug Fixes

* fix the visibility of the X-axis with the grid and labels enabled ([#331](https://github.com/gravity-ui/charts/issues/331)) ([c58de08](https://github.com/gravity-ui/charts/commit/c58de08573991eb2012bd2e1b5026ef3ec000325))

## [1.27.4](https://github.com/gravity-ui/charts/compare/v1.27.3...v1.27.4) (2025-12-19)


### Bug Fixes

* fix right y-axis rotated title position ([#328](https://github.com/gravity-ui/charts/issues/328)) ([7fb8617](https://github.com/gravity-ui/charts/commit/7fb8617e4ccdbe3ccd2ea4dbd121d6e5ca372d03))

## [1.27.3](https://github.com/gravity-ui/charts/compare/v1.27.2...v1.27.3) (2025-12-17)


### Bug Fixes

* fix range slider default size updating ([#323](https://github.com/gravity-ui/charts/issues/323)) ([7017cf5](https://github.com/gravity-ui/charts/commit/7017cf59abb60279cdd6cf40ddcd1f64c8569b55))
* x-axis title position with disabled axis labels ([#324](https://github.com/gravity-ui/charts/issues/324)) ([b641de5](https://github.com/gravity-ui/charts/commit/b641de5d6c811db8ee78fb9d2a25c18a2ac84877))

## [1.27.2](https://github.com/gravity-ui/charts/compare/v1.27.1...v1.27.2) (2025-12-16)


### Bug Fixes

* x-axis labels (chart with split) ([#321](https://github.com/gravity-ui/charts/issues/321)) ([ae91710](https://github.com/gravity-ui/charts/commit/ae91710b26dac7adb5c816d95a0c1031dbdcc6b2))

## [1.27.1](https://github.com/gravity-ui/charts/compare/v1.27.0...v1.27.1) (2025-12-16)


### Bug Fixes

* x-axis rotated labels (45deg) ([#318](https://github.com/gravity-ui/charts/issues/318)) ([b9059b5](https://github.com/gravity-ui/charts/commit/b9059b5eae2e224d16418b4aab03073bf1e13cc7))
* x-axis ticks ([#320](https://github.com/gravity-ui/charts/issues/320)) ([7f19e9c](https://github.com/gravity-ui/charts/commit/7f19e9c23f9682e20d443e7c3eb3554e2209bfb6))

## [1.27.0](https://github.com/gravity-ui/charts/compare/v1.26.1...v1.27.0) (2025-12-15)


### Features

* add title qa option ([#310](https://github.com/gravity-ui/charts/issues/310)) ([a2cc374](https://github.com/gravity-ui/charts/commit/a2cc37469abb3512081e3419eeb040f6b7ec8868))
* html option for y-axis title ([#311](https://github.com/gravity-ui/charts/issues/311)) ([801cf07](https://github.com/gravity-ui/charts/commit/801cf07037423fe2756ea699a4dea0751fc183b4))
* y-axis title rotation ([#307](https://github.com/gravity-ui/charts/issues/307)) ([9b452ed](https://github.com/gravity-ui/charts/commit/9b452ed23f87029f1e7f57858b09ade53d853c4a))


### Bug Fixes

* properly sync zoom state and range slider state ([#309](https://github.com/gravity-ui/charts/issues/309)) ([bfa8857](https://github.com/gravity-ui/charts/commit/bfa88571eae276acc0ec4d323fb99f7c4b8d925d))
* x-axis labels position ([#304](https://github.com/gravity-ui/charts/issues/304)) ([1cfa59d](https://github.com/gravity-ui/charts/commit/1cfa59dbadb31c6499f004ecfa1d6ebcf559c009))

## [1.26.1](https://github.com/gravity-ui/charts/compare/v1.26.0...v1.26.1) (2025-12-10)


### Bug Fixes

* continuous legend position ([#305](https://github.com/gravity-ui/charts/issues/305)) ([da26e8e](https://github.com/gravity-ui/charts/commit/da26e8e928e31f98a185831a8b3b7016fb7bc224))

## [1.26.0](https://github.com/gravity-ui/charts/compare/v1.25.0...v1.26.0) (2025-12-09)


### Features

* **Legend:** add `left` and `right` options to `legend.position` config  ([#280](https://github.com/gravity-ui/charts/issues/280)) ([bef146b](https://github.com/gravity-ui/charts/commit/bef146b0ca9a5ed13a32898c74767e5d44e37227))

## [1.25.0](https://github.com/gravity-ui/charts/compare/v1.24.2...v1.25.0) (2025-12-09)


### Features

* add legend grouping ([#292](https://github.com/gravity-ui/charts/issues/292)) ([4e33906](https://github.com/gravity-ui/charts/commit/4e33906153973babdea9acc242350899fb69571b))


### Bug Fixes

* **Area, Bar-x,Bar-y:** fix incorrect category axis behavior in case of nullMode="connect" and nullNode='skip' ([#300](https://github.com/gravity-ui/charts/issues/300)) ([46c2d9f](https://github.com/gravity-ui/charts/commit/46c2d9f788e47d2e3d446f5bcafcc0ec95196154))
* bar-x with the similar data should be displayed the same for different types of axes ([#295](https://github.com/gravity-ui/charts/issues/295)) ([eb10f43](https://github.com/gravity-ui/charts/commit/eb10f4382020cd8ebdc5ce981286d2a4a41c6334))
* legend position and symbol offset ([#302](https://github.com/gravity-ui/charts/issues/302)) ([9913c28](https://github.com/gravity-ui/charts/commit/9913c28edae63123735995ffef71fc0366a0888a))
* series with a single point in the data ([#296](https://github.com/gravity-ui/charts/issues/296)) ([0554e7c](https://github.com/gravity-ui/charts/commit/0554e7c8364b09c647e3e63edead6f6ae4e2ab59))
* **Waterfall:** fix calculation of yValue for total item ([#297](https://github.com/gravity-ui/charts/issues/297)) ([24eaa67](https://github.com/gravity-ui/charts/commit/24eaa67a66fae7d0cfc2281006945d4e058a3e7d))

## [1.24.2](https://github.com/gravity-ui/charts/compare/v1.24.1...v1.24.2) (2025-11-27)


### Bug Fixes

* x-axis max value padding should affect axis scale domain, not range ([#288](https://github.com/gravity-ui/charts/issues/288)) ([326f4b5](https://github.com/gravity-ui/charts/commit/326f4b590c1efb7041b34639e0f1a2e05eadfc14))

## [1.24.1](https://github.com/gravity-ui/charts/compare/v1.24.0...v1.24.1) (2025-11-27)


### Bug Fixes

* area series with the same y values ([#290](https://github.com/gravity-ui/charts/issues/290)) ([e3bc78e](https://github.com/gravity-ui/charts/commit/e3bc78e8b79f07eebd190e3e84c44b912f978fca))
* basic area split ([#286](https://github.com/gravity-ui/charts/issues/286)) ([793fbe7](https://github.com/gravity-ui/charts/commit/793fbe7083c7daa55a3914344857ddfae3f6a168))
* basic bar-x split ([#283](https://github.com/gravity-ui/charts/issues/283)) ([85d94fd](https://github.com/gravity-ui/charts/commit/85d94fd30d3133174a2fc3befa98fb10acc1d258))
* fix the label positioning in the area series ([#287](https://github.com/gravity-ui/charts/issues/287)) ([55e1ff1](https://github.com/gravity-ui/charts/commit/55e1ff1769a8949a9ef954fabd2c0de62cb53bd8))
* fix zoom in case of min/max usage ([#284](https://github.com/gravity-ui/charts/issues/284)) ([f397251](https://github.com/gravity-ui/charts/commit/f3972513ff62c885f6a653a98724e6c4bfc986cb))

## [1.24.0](https://github.com/gravity-ui/charts/compare/v1.23.0...v1.24.0) (2025-11-25)


### Features

* add basic range slider ([#264](https://github.com/gravity-ui/charts/issues/264)) ([ef9ebf2](https://github.com/gravity-ui/charts/commit/ef9ebf2ae810cacb1107ec8c77ae784e56e90556))
* add position to the legend configuration (top and bottom options) ([#263](https://github.com/gravity-ui/charts/issues/263)) ([e421cf5](https://github.com/gravity-ui/charts/commit/e421cf5c38b872c000473918884e6c03b7cf19fe))
* basic funnel chart ([#241](https://github.com/gravity-ui/charts/issues/241)) ([8a65bf0](https://github.com/gravity-ui/charts/commit/8a65bf0199786883b587777416e7cec75a48b44e))


### Bug Fixes

* bar-x percent stacking (linear x-axis) ([#268](https://github.com/gravity-ui/charts/issues/268)) ([d202689](https://github.com/gravity-ui/charts/commit/d2026891ca2b3931bc55fb8d8c6bbd7b5b6865a6))
* ignore `maxPadding` in case of range slider using ([#279](https://github.com/gravity-ui/charts/issues/279)) ([cf0e266](https://github.com/gravity-ui/charts/commit/cf0e2669e6925220f12209696f50aadf66b73707))
* line series dataLabels position ([#281](https://github.com/gravity-ui/charts/issues/281)) ([82245b2](https://github.com/gravity-ui/charts/commit/82245b2986d3f369c27443f7bb58f7532278c5e6))
* only the necessary free space should be reserved for data-labels ([#282](https://github.com/gravity-ui/charts/issues/282)) ([ce40ad8](https://github.com/gravity-ui/charts/commit/ce40ad8853aafcd88e529a416cbac387beed26bf))

## [1.23.0](https://github.com/gravity-ui/charts/compare/v1.22.0...v1.23.0) (2025-11-17)


### Features

* add nullMode for area, bar-x, bar-y, heatmap, line, pie, scatter, waterfall charts ([#243](https://github.com/gravity-ui/charts/issues/243)) ([06547bb](https://github.com/gravity-ui/charts/commit/06547bb1f381c4742cbff3a687d184f00d2baf35))


### Bug Fixes

* fix applyAxisCategoriesOrder ([#265](https://github.com/gravity-ui/charts/issues/265)) ([6ac3cd2](https://github.com/gravity-ui/charts/commit/6ac3cd29cb736e4860c2c9a308b6a42ce5a330e0))
* properly handle zoom configuration for unzoomable charts ([#261](https://github.com/gravity-ui/charts/issues/261)) ([2d85319](https://github.com/gravity-ui/charts/commit/2d853192ac7c858f158008b68a57883c6f32c412))

## [1.22.0](https://github.com/gravity-ui/charts/compare/v1.21.0...v1.22.0) (2025-11-10)


### Features

* add reset zoom button configuration ([#253](https://github.com/gravity-ui/charts/issues/253)) ([b5da66a](https://github.com/gravity-ui/charts/commit/b5da66a46c07d22f43cce59b68991fc7f03e78c9))


### Bug Fixes

* fix text size calculation ([#252](https://github.com/gravity-ui/charts/issues/252)) ([3ad7db0](https://github.com/gravity-ui/charts/commit/3ad7db09989a3bab7d33597753644913bea2fc2f))

## [1.21.0](https://github.com/gravity-ui/charts/compare/v1.20.0...v1.21.0) (2025-11-07)


### Features

* support min/max for category axes ([#244](https://github.com/gravity-ui/charts/issues/244)) ([d7b07ff](https://github.com/gravity-ui/charts/commit/d7b07ff34eb13c47f64446d66f7961ea6904c2dd))


### Bug Fixes

* chart title color ([#249](https://github.com/gravity-ui/charts/issues/249)) ([d519bac](https://github.com/gravity-ui/charts/commit/d519bac649b71caae41da97ed538e8ab4cb6ce81))
* fix incorrect selection of the nearest bar when hovering ([#248](https://github.com/gravity-ui/charts/issues/248)) ([33808d6](https://github.com/gravity-ui/charts/commit/33808d6808a7e45b2d7757b93adf7eeecb1d3327))
* y-axis labels rotation ([#246](https://github.com/gravity-ui/charts/issues/246)) ([0392615](https://github.com/gravity-ui/charts/commit/0392615cf7a8c7ffd4550eb8bf70d27b1e69d8c4))

## [1.20.0](https://github.com/gravity-ui/charts/compare/v1.19.0...v1.20.0) (2025-10-30)


### Features

* **validation:** add validation for duplicate category values in axes ([#229](https://github.com/gravity-ui/charts/issues/229)) ([a4b294b](https://github.com/gravity-ui/charts/commit/a4b294be6230f5b0457db0cee188f94e8ed1e4d8))


### Bug Fixes

* fix chart update with new categories on the x-axis ([#232](https://github.com/gravity-ui/charts/issues/232)) ([5dfcab3](https://github.com/gravity-ui/charts/commit/5dfcab38a406739b62908d1e2e6b3731a024b205))

## [1.19.0](https://github.com/gravity-ui/charts/compare/v1.18.2...v1.19.0) (2025-10-29)


### Features

* add heatmap series type ([#226](https://github.com/gravity-ui/charts/issues/226)) ([f6cd22b](https://github.com/gravity-ui/charts/commit/f6cd22be400c52c4372ec1291a2468cd2a879b14))


### Bug Fixes

* fix y-axis label available space ([#230](https://github.com/gravity-ui/charts/issues/230)) ([b9bdd87](https://github.com/gravity-ui/charts/commit/b9bdd8738086126f1a5ea1269b7c8669044412fb))
* y-axis labels should be displayed considering only the visible series ([#227](https://github.com/gravity-ui/charts/issues/227)) ([4902ed0](https://github.com/gravity-ui/charts/commit/4902ed061fcf131fb656aa2696f5de5d5c341e8b))

## [1.18.2](https://github.com/gravity-ui/charts/compare/v1.18.1...v1.18.2) (2025-10-27)


### Bug Fixes

* labels that don't fit inside bars ([#224](https://github.com/gravity-ui/charts/issues/224)) ([7d2dff3](https://github.com/gravity-ui/charts/commit/7d2dff3cb2f5ce81c30682619fba7866c1a578ae))
* should throw no-data error for empty data in all series ([#222](https://github.com/gravity-ui/charts/issues/222)) ([a8f3471](https://github.com/gravity-ui/charts/commit/a8f347188d771a54890a1390c92bdf5c6777d616))

## [1.18.1](https://github.com/gravity-ui/charts/compare/v1.18.0...v1.18.1) (2025-10-27)


### Bug Fixes

* fix bar-y data labels outside plot boundaries ([#217](https://github.com/gravity-ui/charts/issues/217)) ([9bc4170](https://github.com/gravity-ui/charts/commit/9bc41705908816d479f09df3a5b019dcf355f4c3))
* fix bar-y datetime zoom ([#219](https://github.com/gravity-ui/charts/issues/219)) ([3c76e55](https://github.com/gravity-ui/charts/commit/3c76e5593dc7689d03d31055c700568675be1219))
* labels on the x-axis for percentage stacking bar-y ([#221](https://github.com/gravity-ui/charts/issues/221)) ([3dcfc50](https://github.com/gravity-ui/charts/commit/3dcfc5089a854b186941393b3e570020420ce19b))
* y-axis ticks count and position ([#220](https://github.com/gravity-ui/charts/issues/220)) ([d09eb81](https://github.com/gravity-ui/charts/commit/d09eb8144d244c4b2ec50f01a8f70716b8333dcc))

## [1.18.0](https://github.com/gravity-ui/charts/compare/v1.17.0...v1.18.0) (2025-10-21)


### Features

* add tooltip qa attribute option ([#216](https://github.com/gravity-ui/charts/issues/216)) ([c81ea4a](https://github.com/gravity-ui/charts/commit/c81ea4a50c3cf712bcf1f77e9d5052c1860ec870))


### Bug Fixes

* properly handle null data in bar-y & scatter ([#213](https://github.com/gravity-ui/charts/issues/213)) ([8228fde](https://github.com/gravity-ui/charts/commit/8228fde4879d35fd459f382ab82e0aa8a104cccf))
* tooltip header default date format ([#215](https://github.com/gravity-ui/charts/issues/215)) ([8b7f501](https://github.com/gravity-ui/charts/commit/8b7f5011934ab39c3a1c68612ec79053cb82959c))
* y-axis top label ([#212](https://github.com/gravity-ui/charts/issues/212)) ([fbb5688](https://github.com/gravity-ui/charts/commit/fbb56887164e73f7292fba40d172c0b5dc3fcc57))

## [1.17.0](https://github.com/gravity-ui/charts/compare/v1.16.0...v1.17.0) (2025-10-17)


### Features

* refactoring Y-axis rendering ([#209](https://github.com/gravity-ui/charts/issues/209)) ([368f284](https://github.com/gravity-ui/charts/commit/368f2840974d077edbf6780a7bf9c8fe25b4ccdf))


### Bug Fixes

* tooltip headerFormat ([#210](https://github.com/gravity-ui/charts/issues/210)) ([849bde2](https://github.com/gravity-ui/charts/commit/849bde27ddba1d0306267bfb8fb65ef3306ca1cd))

## [1.16.0](https://github.com/gravity-ui/charts/compare/v1.15.0...v1.16.0) (2025-10-16)


### Features

* improve overflowed tooltip rows view ([#205](https://github.com/gravity-ui/charts/issues/205)) ([1d4d21a](https://github.com/gravity-ui/charts/commit/1d4d21ad064a3d0eb98e221144e3174c9b884b42))
* series tooltip formatting ([#204](https://github.com/gravity-ui/charts/issues/204)) ([5b9e51f](https://github.com/gravity-ui/charts/commit/5b9e51fad2e9cacde061306c00273c2758dc7478))


### Bug Fixes

* fix datetime formatting in ru locale ([#202](https://github.com/gravity-ui/charts/issues/202)) ([58c02ea](https://github.com/gravity-ui/charts/commit/58c02eaa50d273372aa3b3e444f0754de92b7183))

## [1.15.0](https://github.com/gravity-ui/charts/compare/v1.14.0...v1.15.0) (2025-10-14)


### Features

* tooltip rowRenderer option ([#199](https://github.com/gravity-ui/charts/issues/199)) ([57fabec](https://github.com/gravity-ui/charts/commit/57fabecd2981e597c4f894f8fbe39b5884329db9))


### Bug Fixes

* calculate x-axis nicing for dense charts with many points ([#201](https://github.com/gravity-ui/charts/issues/201)) ([82c3e1c](https://github.com/gravity-ui/charts/commit/82c3e1cc16c46544a5b7dbae10b73b4e43d05d84))

## [1.14.0](https://github.com/gravity-ui/charts/compare/v1.13.2...v1.14.0) (2025-10-13)


### Features

* support html in categories axes labels ([#197](https://github.com/gravity-ui/charts/issues/197)) ([d6bf869](https://github.com/gravity-ui/charts/commit/d6bf8695207e333366cc0e57aa0d1418c4095a7b))

## [1.13.2](https://github.com/gravity-ui/charts/compare/v1.13.1...v1.13.2) (2025-10-10)


### Bug Fixes

* bar-y bar size with reverse order on Y-axis ([#192](https://github.com/gravity-ui/charts/issues/192)) ([5162b02](https://github.com/gravity-ui/charts/commit/5162b0205b43752ed930cfc00188e497ca0043df))
* border should be ignored for dense bars in bar-y series ([#195](https://github.com/gravity-ui/charts/issues/195)) ([93fb95c](https://github.com/gravity-ui/charts/commit/93fb95ca443d2c54ab1ad791958ca94a860a8cdb))

## [1.13.1](https://github.com/gravity-ui/charts/compare/v1.13.0...v1.13.1) (2025-10-10)


### Bug Fixes

* bar-y and bar-x stack gap ([#190](https://github.com/gravity-ui/charts/issues/190)) ([d1fdd59](https://github.com/gravity-ui/charts/commit/d1fdd596916f959584f64e74792f057a88e9dd42))

## [1.13.0](https://github.com/gravity-ui/charts/compare/v1.12.0...v1.13.0) (2025-10-09)


### Features

* axis order ([#184](https://github.com/gravity-ui/charts/issues/184)) ([244116c](https://github.com/gravity-ui/charts/commit/244116cb5eef184367f9e68f28a2d7bd59bf2a9f))
* bar-y series border color and width ([#185](https://github.com/gravity-ui/charts/issues/185)) ([9803347](https://github.com/gravity-ui/charts/commit/98033477f79761309f168d35ab76db5833f36b38))
* plot lines and bands label ([#182](https://github.com/gravity-ui/charts/issues/182)) ([ed4f9ee](https://github.com/gravity-ui/charts/commit/ed4f9ee1cc4e383445a65e2dee011eeaeaf25d05))


### Bug Fixes

* bar-x, bar-y zero values ([#189](https://github.com/gravity-ui/charts/issues/189)) ([a25d872](https://github.com/gravity-ui/charts/commit/a25d8722d3e1d71f05fbffb79480c34c07d77706))
* bar-y item color in tooltip ([#187](https://github.com/gravity-ui/charts/issues/187)) ([bbee417](https://github.com/gravity-ui/charts/commit/bbee41733b6c0ad9759081e1103ee63546cae3bb))
* bar-y overlapping dataLabels ([#188](https://github.com/gravity-ui/charts/issues/188)) ([bdbad5a](https://github.com/gravity-ui/charts/commit/bdbad5a464e6728fd753772c18b4133939e9306d))
* display all items in a tooltip for grouped bar-y series ([#186](https://github.com/gravity-ui/charts/issues/186)) ([bcadf58](https://github.com/gravity-ui/charts/commit/bcadf5802b9f674b6badbe0516b0e804cc7e0b8c))

## [1.12.0](https://github.com/gravity-ui/charts/compare/v1.11.4...v1.12.0) (2025-10-06)


### Features

* add `tooltip.totals` option ([#179](https://github.com/gravity-ui/charts/issues/179)) ([ff03089](https://github.com/gravity-ui/charts/commit/ff030898fca78513431c18ac049626a401b1f465))


### Bug Fixes

* fix bar-y chart layout ([#181](https://github.com/gravity-ui/charts/issues/181)) ([3545fcb](https://github.com/gravity-ui/charts/commit/3545fcbeb1f4b20e6cf7a51d4615eea1f73ca811))

## [1.11.4](https://github.com/gravity-ui/charts/compare/v1.11.3...v1.11.4) (2025-10-01)


### Bug Fixes

* legend item click should set series visibility ([#178](https://github.com/gravity-ui/charts/issues/178)) ([9a89c04](https://github.com/gravity-ui/charts/commit/9a89c0418b413939b639b9bfdcdebcc7909a92a3))
* legend position ([#176](https://github.com/gravity-ui/charts/issues/176)) ([fee8430](https://github.com/gravity-ui/charts/commit/fee8430ebd3dd995e502930f5a2e68e72fc858ac))

## [1.11.3](https://github.com/gravity-ui/charts/compare/v1.11.2...v1.11.3) (2025-10-01)


### Bug Fixes

* fix last y-axis label position ([#173](https://github.com/gravity-ui/charts/issues/173)) ([1e614cb](https://github.com/gravity-ui/charts/commit/1e614cb220ab56c2467e2cd8761c150957ebb5c1))
* the legend is displayed with the old version of the config when updating the props ([#175](https://github.com/gravity-ui/charts/issues/175)) ([af1d79d](https://github.com/gravity-ui/charts/commit/af1d79d8f498623fedad11d299eb21ad2f36b283))

## [1.11.2](https://github.com/gravity-ui/charts/compare/v1.11.1...v1.11.2) (2025-09-29)


### Bug Fixes

* formatting settings for axis labels ([#172](https://github.com/gravity-ui/charts/issues/172)) ([91eb0ea](https://github.com/gravity-ui/charts/commit/91eb0ea9866d86e8461e14f5b8753a4a80a9090d))
* waterfall tooltip total value ([#171](https://github.com/gravity-ui/charts/issues/171)) ([3a00a4b](https://github.com/gravity-ui/charts/commit/3a00a4b9f931c4ab133a2591c16498a2ddd8e221))
* zoom fixes for area & line charts ([#168](https://github.com/gravity-ui/charts/issues/168)) ([1ae4c3a](https://github.com/gravity-ui/charts/commit/1ae4c3af22dc03ac45b87724a34f7465992fe5ab))

## [1.11.1](https://github.com/gravity-ui/charts/compare/v1.11.0...v1.11.1) (2025-09-19)


### Bug Fixes

* custom font issues ([#164](https://github.com/gravity-ui/charts/issues/164)) ([9672214](https://github.com/gravity-ui/charts/commit/9672214cd51bc0403e658d49ab48be3d8f05a481))

## [1.11.0](https://github.com/gravity-ui/charts/compare/v1.10.2...v1.11.0) (2025-09-19)


### Features

* add `max` property to x-axis & y-axis ([#157](https://github.com/gravity-ui/charts/issues/157)) ([1093042](https://github.com/gravity-ui/charts/commit/10930421349a2368a11ee9ad24753daaa2d5767b))


### Bug Fixes

* axis bottom generator for one tick label ([#162](https://github.com/gravity-ui/charts/issues/162)) ([559dac8](https://github.com/gravity-ui/charts/commit/559dac8310c0ce5a5b248cc7c4de3d9d2b5a97c3))

## [1.10.2](https://github.com/gravity-ui/charts/compare/v1.10.1...v1.10.2) (2025-09-19)


### Bug Fixes

* the legend axis (gradient) is re-added for custom fonts ([#158](https://github.com/gravity-ui/charts/issues/158)) ([9043094](https://github.com/gravity-ui/charts/commit/9043094faae6573d1863e21b20b108da22726736))

## [1.10.1](https://github.com/gravity-ui/charts/compare/v1.10.0...v1.10.1) (2025-09-18)


### Bug Fixes

* correct text calculations for a custom font ([#154](https://github.com/gravity-ui/charts/issues/154)) ([ef0a283](https://github.com/gravity-ui/charts/commit/ef0a2833a246ae40b052883680d80e62c6ce5abd))

## [1.10.0](https://github.com/gravity-ui/charts/compare/v1.9.0...v1.10.0) (2025-09-18)


### Features

* add basic zoom feature ([#145](https://github.com/gravity-ui/charts/issues/145)) ([2cf2010](https://github.com/gravity-ui/charts/commit/2cf20103833ef6d8c38516863ea08c11417ab847))


### Bug Fixes

* add waiting time for font loading when calculating text size ([#151](https://github.com/gravity-ui/charts/issues/151)) ([a73471a](https://github.com/gravity-ui/charts/commit/a73471a3e16e2f06c428baf4d99095c8371c03df))
* scatter marker color ([#152](https://github.com/gravity-ui/charts/issues/152)) ([a047bc7](https://github.com/gravity-ui/charts/commit/a047bc7cf7244bfc8b30078428b89e8eb630aceb))

## [1.9.0](https://github.com/gravity-ui/charts/compare/v1.8.0...v1.9.0) (2025-09-08)


### Features

* add crosshair ([#144](https://github.com/gravity-ui/charts/issues/144)) ([e3a93db](https://github.com/gravity-ui/charts/commit/e3a93dbd6c6cc8143057681505a4a2945cb00361))


### Bug Fixes

* properly handle overflowed legend items ([#147](https://github.com/gravity-ui/charts/issues/147)) ([f2f941a](https://github.com/gravity-ui/charts/commit/f2f941af89a56c1197e99c70d5e6e0455e58de1c))

## [1.8.0](https://github.com/gravity-ui/charts/compare/v1.7.1...v1.8.0) (2025-08-29)


### Features

* add `legend.html` option ([#141](https://github.com/gravity-ui/charts/issues/141)) ([4abb18a](https://github.com/gravity-ui/charts/commit/4abb18a0654352f91649a58b593d3728534e584e))

## [1.7.1](https://github.com/gravity-ui/charts/compare/v1.7.0...v1.7.1) (2025-08-27)


### Bug Fixes

* fix getTextWithElipsis ([#139](https://github.com/gravity-ui/charts/issues/139)) ([cfa2a73](https://github.com/gravity-ui/charts/commit/cfa2a735b7140bf6432759fc1729389bad38192a))

## [1.7.0](https://github.com/gravity-ui/charts/compare/v1.6.7...v1.7.0) (2025-08-26)


### Features

* settings to use your own set of colors ([#138](https://github.com/gravity-ui/charts/issues/138)) ([0160417](https://github.com/gravity-ui/charts/commit/0160417cee2d566c971bba2da6b3789a380b5c23))


### Bug Fixes

* **Pie:** performance of the label rendering ([#137](https://github.com/gravity-ui/charts/issues/137)) ([a20d2b2](https://github.com/gravity-ui/charts/commit/a20d2b28f9cea0c61f9cbf38c6eb5128098ac74f))
* **Treemap:** labels take up less space than they could ([#135](https://github.com/gravity-ui/charts/issues/135)) ([73a4c7c](https://github.com/gravity-ui/charts/commit/73a4c7c072f7fe67f383b680e75d31fb12bd2857))

## [1.6.7](https://github.com/gravity-ui/charts/compare/v1.6.6...v1.6.7) (2025-08-25)


### Bug Fixes

* **Pie:** pieCenterText ([#133](https://github.com/gravity-ui/charts/issues/133)) ([8e962d4](https://github.com/gravity-ui/charts/commit/8e962d478519ad08db69cba6e036112d5c51b51c))

## [1.6.6](https://github.com/gravity-ui/charts/compare/v1.6.5...v1.6.6) (2025-08-25)


### Bug Fixes

* **Treemap:** processing overflowing treemap labels ([#129](https://github.com/gravity-ui/charts/issues/129)) ([1bf3205](https://github.com/gravity-ui/charts/commit/1bf3205e744ae63244a008f5679d40c129284faf))

## [1.6.5](https://github.com/gravity-ui/charts/compare/v1.6.4...v1.6.5) (2025-08-25)


### Bug Fixes

* **Pie:** fix pieCenterText ([#130](https://github.com/gravity-ui/charts/issues/130)) ([fd779ca](https://github.com/gravity-ui/charts/commit/fd779ca409a6dccae064aec4cbd3fe4e5bc5cd8d))

## [1.6.4](https://github.com/gravity-ui/charts/compare/v1.6.3...v1.6.4) (2025-08-21)


### Bug Fixes

* chart layout ([#127](https://github.com/gravity-ui/charts/issues/127)) ([ed093b4](https://github.com/gravity-ui/charts/commit/ed093b4987230f3ca35263232d53bbfe50ca9c42))

## [1.6.3](https://github.com/gravity-ui/charts/compare/v1.6.2...v1.6.3) (2025-08-21)


### Bug Fixes

* chart sizes are calculated incorrectly if the scale is set for t… ([#123](https://github.com/gravity-ui/charts/issues/123)) ([f5236f7](https://github.com/gravity-ui/charts/commit/f5236f7fb0345f12f10bf7d004961f6d0876328f))

## [1.6.2](https://github.com/gravity-ui/charts/compare/v1.6.1...v1.6.2) (2025-08-21)


### Bug Fixes

* html labels position (chart with margin) ([#121](https://github.com/gravity-ui/charts/issues/121)) ([55bb9e0](https://github.com/gravity-ui/charts/commit/55bb9e068393db98691cb36549900e4ab360302d))

## [1.6.1](https://github.com/gravity-ui/charts/compare/v1.6.0...v1.6.1) (2025-08-21)


### Bug Fixes

* pie html dataLabels (color, textOverflow, etc) ([#119](https://github.com/gravity-ui/charts/issues/119)) ([4d60e93](https://github.com/gravity-ui/charts/commit/4d60e93eb81b4e75b2f4e941e160a9d80e943abe))

## [1.6.0](https://github.com/gravity-ui/charts/compare/v1.5.1...v1.6.0) (2025-08-19)


### Features

* **Pie:** add minRadius option ([#115](https://github.com/gravity-ui/charts/issues/115)) ([f554efd](https://github.com/gravity-ui/charts/commit/f554efd38e8fb4eb5e9a37877c53454b5ca2b742))


### Bug Fixes

* **Pie:** fix html labels overflow ([#112](https://github.com/gravity-ui/charts/issues/112)) ([bd41383](https://github.com/gravity-ui/charts/commit/bd4138339aa9cfe53dc60448f56701dd03da1cf6))
* **Pie:** positioning of html labels ([#118](https://github.com/gravity-ui/charts/issues/118)) ([bb563ad](https://github.com/gravity-ui/charts/commit/bb563ad6a819df9a69b8b81676b70d0aa773c83d))
* treemap labels are being cut off even though there is enough space ([#116](https://github.com/gravity-ui/charts/issues/116)) ([aa13e17](https://github.com/gravity-ui/charts/commit/aa13e17c96c91a9a5d6d3e92135047123c2be2f4))

## [1.5.1](https://github.com/gravity-ui/charts/compare/v1.5.0...v1.5.1) (2025-08-14)


### Bug Fixes

* **Pie:** fix possible chart intersection by connectors ([#109](https://github.com/gravity-ui/charts/issues/109)) ([fcecf02](https://github.com/gravity-ui/charts/commit/fcecf02fa5945b686b7c7488ca81837493ac87c2))
* **Treemap:** labels go beyond the boundaries of the chart ([#111](https://github.com/gravity-ui/charts/issues/111)) ([b416104](https://github.com/gravity-ui/charts/commit/b4161047688c8a0a931191cf86558b7999723c21))

## [1.5.0](https://github.com/gravity-ui/charts/compare/v1.4.0...v1.5.0) (2025-08-11)


### Features

* treemap sorting settings ([#107](https://github.com/gravity-ui/charts/issues/107)) ([1b9a4f8](https://github.com/gravity-ui/charts/commit/1b9a4f8df1958cf5ea6a6ab32653ec54dfd6ee46))


### Bug Fixes

* pie dataLabels collapse into three dots (with enough space) ([#105](https://github.com/gravity-ui/charts/issues/105)) ([819828d](https://github.com/gravity-ui/charts/commit/819828d879147651df68ec3d5537a52dc06f36f1))

## [1.4.0](https://github.com/gravity-ui/charts/compare/v1.3.1...v1.4.0) (2025-08-06)


### Features

* **tooltip:** add bg to active lines in default tooltip ([#99](https://github.com/gravity-ui/charts/issues/99)) ([1f6b691](https://github.com/gravity-ui/charts/commit/1f6b691257ef89c1da374cce133a85db26aebe9a))


### Bug Fixes

* tooltip content padding ([#104](https://github.com/gravity-ui/charts/issues/104)) ([73aabff](https://github.com/gravity-ui/charts/commit/73aabff01fbbabfb3fad53534ad4bc90e0355582))

## [1.3.1](https://github.com/gravity-ui/charts/compare/v1.3.0...v1.3.1) (2025-08-04)


### Bug Fixes

* **Pie:** include label width when calculating radius ([#101](https://github.com/gravity-ui/charts/issues/101)) ([6b937ee](https://github.com/gravity-ui/charts/commit/6b937ee77a6723d909c8e87f3559b01dc1e11cb5))

## [1.3.0](https://github.com/gravity-ui/charts/compare/v1.2.0...v1.3.0) (2025-07-31)


### Features

* legend justifyContent option ([#98](https://github.com/gravity-ui/charts/issues/98)) ([7e48f9a](https://github.com/gravity-ui/charts/commit/7e48f9a129ca30954ce1f9d4719506098317e518))


### Bug Fixes

* fix pie chart horizontal cropping in case of limited container width ([#95](https://github.com/gravity-ui/charts/issues/95)) ([a9742c3](https://github.com/gravity-ui/charts/commit/a9742c377035e02ec14c9c8dc7ea956182f322dc))
* labels go beyond the boundaries of the areas on the treemap ([#97](https://github.com/gravity-ui/charts/issues/97)) ([5f7feda](https://github.com/gravity-ui/charts/commit/5f7fedab5c00a59d6b45b1f495b4ecde377db209))
* remove the extra space on the left in the series without axes ([#93](https://github.com/gravity-ui/charts/issues/93)) ([e641e9b](https://github.com/gravity-ui/charts/commit/e641e9b5cc764f634cdb663776e844c6b6c6e7cf))

## [1.2.0](https://github.com/gravity-ui/charts/compare/v1.1.0...v1.2.0) (2025-07-29)


### Features

* add plot bands ([#85](https://github.com/gravity-ui/charts/issues/85)) ([4be9835](https://github.com/gravity-ui/charts/commit/4be98354cfda55efcd921c0af5a594e92112b4cb))


### Bug Fixes

* chart position ([#92](https://github.com/gravity-ui/charts/issues/92)) ([b16654c](https://github.com/gravity-ui/charts/commit/b16654c4c8c5bd16008e7593e06f10200a449b6d))
* should use style options for html labels ([#91](https://github.com/gravity-ui/charts/issues/91)) ([979e619](https://github.com/gravity-ui/charts/commit/979e61920edfeb60aae0e4876b967696c3275b3a))
* special symbols in dataLabels, title and legend ([#90](https://github.com/gravity-ui/charts/issues/90)) ([c477eec](https://github.com/gravity-ui/charts/commit/c477eecea3c2bff90cbd13b2e48f7c59a95c62a0))

## [1.1.0](https://github.com/gravity-ui/charts/compare/v1.0.1...v1.1.0) (2025-07-24)


### Features

* waterfall legend options ([#79](https://github.com/gravity-ui/charts/issues/79)) ([489326a](https://github.com/gravity-ui/charts/commit/489326a6a7697832e17634c5aeac0639586d095b))


### Bug Fixes

* pie center text color ([#80](https://github.com/gravity-ui/charts/issues/80)) ([37f5480](https://github.com/gravity-ui/charts/commit/37f548053017d276d004b6fafcda0244b777dfa1))
* tooltip closest data for line series ([#77](https://github.com/gravity-ui/charts/issues/77)) ([3321456](https://github.com/gravity-ui/charts/commit/33214568f0690a0ec9ec4d83a4ded243e967ac77))
* tooltip value format ([#84](https://github.com/gravity-ui/charts/issues/84)) ([385605a](https://github.com/gravity-ui/charts/commit/385605aebb25cc9496970c92a176f2827b339bac))

## [1.0.1](https://github.com/gravity-ui/charts/compare/v1.0.0...v1.0.1) (2025-05-28)

* The library has been stabilized and is fully compatible with the latest `0.x` release

## [0.11.1](https://github.com/gravity-ui/charts/compare/v0.11.0...v0.11.1) (2025-05-15)


### Bug Fixes

* ignore nulls for bar-y series ([#65](https://github.com/gravity-ui/charts/issues/65)) ([fdbcc3c](https://github.com/gravity-ui/charts/commit/fdbcc3c7a73ea35cb1f4c27d905ac1bc682afd34))

## [0.11.0](https://github.com/gravity-ui/charts/compare/v0.10.0...v0.11.0) (2025-05-12)


### Features

* add dataLabels format options ([#62](https://github.com/gravity-ui/charts/issues/62)) ([4fd8078](https://github.com/gravity-ui/charts/commit/4fd8078544be594b81d3672493e8494834945e11))
* tooltip value format settings ([#64](https://github.com/gravity-ui/charts/issues/64)) ([45096da](https://github.com/gravity-ui/charts/commit/45096da82dd30dea8537767fa30e7c026cd0f545))

## [0.10.0](https://github.com/gravity-ui/charts/compare/v0.9.0...v0.10.0) (2025-05-07)


### Features

* add radar series ([#59](https://github.com/gravity-ui/charts/issues/59)) ([b894714](https://github.com/gravity-ui/charts/commit/b894714497d6e7a2b4a1a913947a8ce8ec17f3ab))

## [0.9.0](https://github.com/gravity-ui/charts/compare/v0.8.0...v0.9.0) (2025-04-29)


### Features

* add tooltip throttle option ([#52](https://github.com/gravity-ui/charts/issues/52)) ([96d3ca4](https://github.com/gravity-ui/charts/commit/96d3ca439b2bc6f0f2b86884061b62cc20ee7400))
* x-axis plot lines options ([#58](https://github.com/gravity-ui/charts/issues/58)) ([168d5ea](https://github.com/gravity-ui/charts/commit/168d5ea9395b0f39c032611c285dc8f4a256f3a5))


### Bug Fixes

* add all types export ([#49](https://github.com/gravity-ui/charts/issues/49)) ([7d1f711](https://github.com/gravity-ui/charts/commit/7d1f7117320483a932946623d6c97475f78a0af0))
* second y axis position ([#57](https://github.com/gravity-ui/charts/issues/57)) ([0113eb0](https://github.com/gravity-ui/charts/commit/0113eb0e622aa69ad85e7233fe130b2073de6fc8))

## [0.8.0](https://github.com/gravity-ui/charts/compare/v0.7.0...v0.8.0) (2025-03-21)


### Features

* add borderRadius option to bar-x series ([#44](https://github.com/gravity-ui/charts/issues/44)) ([c602e65](https://github.com/gravity-ui/charts/commit/c602e657c095085136a25877facf36338bf8b343))
* add borderRadius option to bar-y series ([#47](https://github.com/gravity-ui/charts/issues/47)) ([f4ac52d](https://github.com/gravity-ui/charts/commit/f4ac52d813b11c85085b05d232c51bb025ddb6b7))
* add sankey series type ([#46](https://github.com/gravity-ui/charts/issues/46)) ([8791f30](https://github.com/gravity-ui/charts/commit/8791f30e7eecf6130b70705bc37114b61285748e))
* segment radius for pie series ([#41](https://github.com/gravity-ui/charts/issues/41)) ([b9cf354](https://github.com/gravity-ui/charts/commit/b9cf3543e9d284978fcddaaf041815e1917c9297))
* yAxis plotLines ([#45](https://github.com/gravity-ui/charts/issues/45)) ([6aea3bc](https://github.com/gravity-ui/charts/commit/6aea3bcf86facdd4a019a7e612d7ac7e27006c35))


### Bug Fixes

* circular dependency in useSeries ([#42](https://github.com/gravity-ui/charts/issues/42)) ([caa6a97](https://github.com/gravity-ui/charts/commit/caa6a9791013428d3cb215f5558373b01e88f3f3))
* plot title color ([#39](https://github.com/gravity-ui/charts/issues/39)) ([cd2325d](https://github.com/gravity-ui/charts/commit/cd2325dacdc8418a1bb8b9d8a0ece2791e2d4c21))

## [0.7.0](https://github.com/gravity-ui/charts/compare/v0.6.1...v0.7.0) (2025-02-18)


### ⚠ BREAKING CHANGES

* update to uikit 7 ([#37](https://github.com/gravity-ui/charts/issues/37)) ([4548824](https://github.com/gravity-ui/charts/commit/45488248a74621020daa157ab2c1c9eadafee4be))

## [0.6.1](https://github.com/gravity-ui/charts/compare/v0.6.0...v0.6.1) (2025-01-09)


### Bug Fixes

* improve tooltip style ([#21](https://github.com/gravity-ui/charts/issues/21)) ([c9667fc](https://github.com/gravity-ui/charts/commit/c9667fcb2191888cefbe9e28959244bfe3f5ffde))
* make labels take up less pie chart space ([#23](https://github.com/gravity-ui/charts/issues/23)) ([9bc7756](https://github.com/gravity-ui/charts/commit/9bc77560659acb29f7b10df116653966e0559560))

## [0.6.0](https://github.com/gravity-ui/charts/compare/v0.5.0...v0.6.0) (2024-12-11)


### Features

* support pinnable tooltip ([#19](https://github.com/gravity-ui/charts/issues/19)) ([ca0e324](https://github.com/gravity-ui/charts/commit/ca0e32414b69bdbcd2074e8a89093e9870e8b42f))

## [0.5.0](https://github.com/gravity-ui/charts/compare/v0.4.1...v0.5.0) (2024-12-05)


### Features

* add legend title alignment option ([#17](https://github.com/gravity-ui/charts/issues/17)) ([5d47b17](https://github.com/gravity-ui/charts/commit/5d47b170b42868cbd9ca40ae4e5aea7522ea3cfd))

## [0.4.1](https://github.com/gravity-ui/charts/compare/v0.4.0...v0.4.1) (2024-12-02)


### Bug Fixes

* **chart-error:** return backward compability with chartkit ([#15](https://github.com/gravity-ui/charts/issues/15)) ([7716851](https://github.com/gravity-ui/charts/commit/7716851ecc5f0622325b72f64cba903a31465ca6))

## [0.4.0](https://github.com/gravity-ui/charts/compare/v0.3.0...v0.4.0) (2024-11-14)


### Features

* add `ChartTooltipContent` & change chart.events.pointermove signature ([#13](https://github.com/gravity-ui/charts/issues/13)) ([5aed61d](https://github.com/gravity-ui/charts/commit/5aed61dd2e11692fff48d564d009e9a19710f6d8))
* support moving touch events ([#11](https://github.com/gravity-ui/charts/issues/11)) ([b898f4e](https://github.com/gravity-ui/charts/commit/b898f4edbababad5b3b75da44d083533a5d9081d))

## [0.3.0](https://github.com/gravity-ui/charts/compare/v0.2.0...v0.3.0) (2024-11-12)


### Features

* add chart.events.pointermove property ([#9](https://github.com/gravity-ui/charts/issues/9)) ([6e2822a](https://github.com/gravity-ui/charts/commit/6e2822ab49fd3650e91da81aaa69e375b62874ac))

## [0.2.0](https://github.com/gravity-ui/charts/compare/v0.1.1...v0.2.0) (2024-11-11)


### Features

* add CustomShapeRenderer export ([#7](https://github.com/gravity-ui/charts/issues/7)) ([2d7e009](https://github.com/gravity-ui/charts/commit/2d7e0097126814bb7de3a03ba2617fb5fdf443c7))

## [0.1.1](https://github.com/gravity-ui/charts/compare/v1.0.0...v1.0.1) (2024-11-11)


### Bug Fixes

* add i18n keysets data to build ([#5](https://github.com/gravity-ui/charts/issues/5)) ([39a2f0e](https://github.com/gravity-ui/charts/commit/39a2f0ebd97e15041b7b00f01022be125987e9ec))

## 0.1.0 (2024-11-08)


### Features

* move library core from @gravity-ui/chartkit ([#2](https://github.com/gravity-ui/charts/issues/2)) ([c66b964](https://github.com/gravity-ui/charts/commit/c66b96436ab811fc0e05a6aecec06da75cfdf7fd))
