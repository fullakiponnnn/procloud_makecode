/**
 * 浅草寺 (Senso-ji Temple) 自動建築プロジェクト
 * Minecraft Education - MakeCode (Static TypeScript)
 *
 * チャットコマンド:
 *   sensoji       - 浅草寺の境内全体（雷門・仲見世・宝蔵門・常香炉・手水舎・五重塔・本堂）を建築
 *   kaminarimon   - 雷門のみを建築
 *   nakamise      - 仲見世通りのみを建築
 *   hozomon       - 宝蔵門（大わらじ付き）のみを建築
 *   gojunoto      - 五重塔のみを建築
 *   hondo         - 本堂のみを建築
 *   clear_sensoji - 浅草寺エリアを更地に戻す
 */

//% color="#C81D25" icon="\uf1ad" block="浅草寺" weight=100
namespace sensoji {
    // 建築の基準となるワールド座標（整数）
    let ox = 0
    let oy = 0
    let oz = 0

    // 境内全体の相対座標範囲（プレイヤーの北向き -Z 方向へ展開）
    const AREA_MIN_X = -32
    const AREA_MAX_X = 26
    const AREA_MIN_Y = 0
    const AREA_MAX_Y = 46
    const AREA_MIN_Z = -92
    const AREA_MAX_Z = 4

    // Minecraft /fill コマンドの上限（32,768ブロック）を確実に下回るチャンクサイズ
    // 最大 16 * 16 * 32 = 8,192 ブロック/回
    const CHUNK_X = 16
    const CHUNK_Y = 16
    const CHUNK_Z = 32

    /**
     * プレイヤーの現在座標を整数化して建築の基準点に設定する
     */
    function setOriginFromPlayer(): void {
        const p = player.position().toWorld()
        ox = Math.floor(p.getValue(Axis.X))
        oy = Math.floor(p.getValue(Axis.Y))
        oz = Math.floor(p.getValue(Axis.Z))
    }

    /**
     * 基準点からの相対座標をワールド座標 Position に変換する
     */
    function at(rx: number, ry: number, rz: number): Position {
        return world(ox + Math.floor(rx), oy + Math.floor(ry), oz + Math.floor(rz))
    }

    /**
     * 指定した相対座標に単一ブロックを設置する
     */
    function placeAt(block: number, rx: number, ry: number, rz: number): void {
        blocks.place(block, at(rx, ry, rz))
    }

    /**
     * 範囲を安全なチャンクに分割してブロックで塗りつぶす（32,768制限対策）
     */
    function fillBox(
        block: number,
        x1: number,
        y1: number,
        z1: number,
        x2: number,
        y2: number,
        z2: number
    ): void {
        const minX = Math.floor(Math.min(x1, x2))
        const maxX = Math.floor(Math.max(x1, x2))
        const minY = Math.floor(Math.min(y1, y2))
        const maxY = Math.floor(Math.max(y1, y2))
        const minZ = Math.floor(Math.min(z1, z2))
        const maxZ = Math.floor(Math.max(z1, z2))

        for (let cx = minX; cx <= maxX; cx += CHUNK_X) {
            const ex = Math.min(cx + CHUNK_X - 1, maxX)
            for (let cy = minY; cy <= maxY; cy += CHUNK_Y) {
                const ey = Math.min(cy + CHUNK_Y - 1, maxY)
                for (let cz = minZ; cz <= maxZ; cz += CHUNK_Z) {
                    const ez = Math.min(cz + CHUNK_Z - 1, maxZ)
                    blocks.fill(block, at(cx, cy, cz), at(ex, ey, ez), FillOperation.Replace)
                }
            }
        }
    }

    /**
     * 中空の直方体（外枠6面）を設置する
     */
    function fillHollowBox(
        block: number,
        x1: number,
        y1: number,
        z1: number,
        x2: number,
        y2: number,
        z2: number
    ): void {
        const minX = Math.floor(Math.min(x1, x2))
        const maxX = Math.floor(Math.max(x1, x2))
        const minY = Math.floor(Math.min(y1, y2))
        const maxY = Math.floor(Math.max(y1, y2))
        const minZ = Math.floor(Math.min(z1, z2))
        const maxZ = Math.floor(Math.max(z1, z2))

        // 床・天井
        fillBox(block, minX, minY, minZ, maxX, minY, maxZ)
        fillBox(block, minX, maxY, minZ, maxX, maxY, maxZ)
        // 南北の壁
        fillBox(block, minX, minY, minZ, maxX, maxY, minZ)
        fillBox(block, minX, minY, maxZ, maxX, maxY, maxZ)
        // 東西の壁
        fillBox(block, minX, minY, minZ, minX, maxY, maxZ)
        fillBox(block, maxX, minY, minZ, maxX, maxY, maxZ)
    }

    /**
     * 指定座標へプレイヤーを移動してチャンク読み込みを待つ
     */
    function moveToLoadChunk(rx: number, ry: number, rz: number): void {
        player.teleport(at(rx, ry, rz))
        pause(400)
    }

    /**
     * 日本建築の伝統的な入母屋屋根（反り・鬼瓦・棟装飾付き）を作成する
     * 東西方向（X軸）に大棟が走る形状
     */
    function buildIrimoyaRoof(
        cx: number,
        baseY: number,
        cz: number,
        halfW: number,
        halfD: number,
        height: number,
        hasGable: boolean
    ): void {
        // 下層（軒先〜反り）
        for (let step = 0; step < height; step++) {
            const ratio = height > 1 ? step / (height - 1) : 1
            // 曲線的な傾斜（下ほど緩やか、上ほど急）
            const insetZ = Math.floor(ratio * ratio * halfD + ratio * 0.65 * (halfD - Math.floor(ratio * halfD)))
            const curHalfD = Math.max(0, halfD - Math.min(halfD, Math.floor((step * halfD) / Math.max(1, height - 1))))
            const curHalfW = hasGable
                ? Math.max(1, halfW - Math.floor((step * Math.max(0, halfW - Math.floor(halfW * 0.72))) / Math.max(1, height - 1)))
                : Math.max(0, halfW - Math.min(halfW, Math.floor((step * halfW) / Math.max(1, height - 1))))
            const y = baseY + step

            // 瓦の本体
            if (curHalfD >= 0) {
                fillBox(GRAY_CONCRETE, cx - curHalfW, y, cz - curHalfD, cx + curHalfW, y, cz + curHalfD)
            }

            // 屋根の縁取り・隅木（軒先と左右の妻・隅に黒瓦、中間面は本瓦のグレーを見せる）
            if (step === 0) {
                fillBox(BLACK_CONCRETE, cx - curHalfW, y, cz - curHalfD, cx + curHalfW, y, cz - curHalfD)
                fillBox(BLACK_CONCRETE, cx - curHalfW, y, cz + curHalfD, cx + curHalfW, y, cz + curHalfD)
            }
            fillBox(BLACK_CONCRETE, cx - curHalfW, y, cz - curHalfD, cx - curHalfW, y, cz + curHalfD)
            fillBox(BLACK_CONCRETE, cx + curHalfW, y, cz - curHalfD, cx + curHalfW, y, cz + curHalfD)
            // 四隅の降り棟（黒瓦アクセント）
            if (step > 0 && curHalfD > 0) {
                placeAt(BLACK_CONCRETE, cx - curHalfW, y, cz - curHalfD)
                placeAt(BLACK_CONCRETE, cx + curHalfW, y, cz - curHalfD)
                placeAt(BLACK_CONCRETE, cx - curHalfW, y, cz + curHalfD)
                placeAt(BLACK_CONCRETE, cx + curHalfW, y, cz + curHalfD)
            }

            // 軒先（最下層）に四隅の「反り」を追加
            if (step === 0) {
                placeAt(BLACK_CONCRETE, cx - curHalfW - 1, y + 1, cz - curHalfD - 1)
                placeAt(BLACK_CONCRETE, cx + curHalfW + 1, y + 1, cz - curHalfD - 1)
                placeAt(BLACK_CONCRETE, cx - curHalfW - 1, y + 1, cz + curHalfD + 1)
                placeAt(BLACK_CONCRETE, cx + curHalfW + 1, y + 1, cz + curHalfD + 1)

                // 反り下の垂木（朱色）
                placeAt(RED_CONCRETE, cx - curHalfW, y, cz - curHalfD)
                placeAt(RED_CONCRETE, cx + curHalfW, y, cz - curHalfD)
                placeAt(RED_CONCRETE, cx - curHalfW, y, cz + curHalfD)
                placeAt(RED_CONCRETE, cx + curHalfW, y, cz + curHalfD)
            }

            // 入母屋の妻壁（東西の白い三角壁）
            if (hasGable && step >= 1 && step <= height - 2 && curHalfD >= 2) {
                const gableInnerD = curHalfD - 1
                fillBox(WHITE_CONCRETE, cx - curHalfW + 1, y, cz - gableInnerD, cx - curHalfW + 1, y, cz + gableInnerD)
                fillBox(WHITE_CONCRETE, cx + curHalfW - 1, y, cz - gableInnerD, cx + curHalfW - 1, y, cz + gableInnerD)
                // 妻飾り（黒枠）
                placeAt(BLACK_CONCRETE, cx - curHalfW + 1, y, cz)
                placeAt(BLACK_CONCRETE, cx + curHalfW - 1, y, cz)
            }

            // 未使用警告回避（curHalfD と整合）
            if (insetZ < 0) {
                placeAt(GRAY_CONCRETE, cx, y, cz)
            }
        }

        // 大棟（最上段）と黄金の鬼瓦・鴟尾
        const ridgeY = baseY + height
        const ridgeHalfW = hasGable
            ? Math.max(1, Math.floor(halfW * 0.72))
            : Math.max(0, halfW - height + 1)
        fillBox(BLACK_CONCRETE, cx - ridgeHalfW, ridgeY, cz, cx + ridgeHalfW, ridgeY, cz)
        fillBox(GOLD_BLOCK, cx - ridgeHalfW, ridgeY, cz, cx - ridgeHalfW, ridgeY + 1, cz)
        fillBox(GOLD_BLOCK, cx + ridgeHalfW, ridgeY, cz, cx + ridgeHalfW, ridgeY + 1, cz)
        placeAt(GOLD_BLOCK, cx - ridgeHalfW - 1, ridgeY + 1, cz)
        placeAt(GOLD_BLOCK, cx + ridgeHalfW + 1, ridgeY + 1, cz)
        if (ridgeHalfW >= 2) {
            placeAt(GOLD_BLOCK, cx, ridgeY + 1, cz)
        }
    }

    /**
     * 浅草寺名物の大提灯を作成する
     */
    function buildGiantLantern(
        cx: number,
        bottomY: number,
        cz: number,
        radius: number,
        height: number
    ): void {
        const minY = bottomY
        const maxY = bottomY + height - 1

        for (let y = minY; y <= maxY; y++) {
            const isCap = (y === minY || y === maxY)
            const curR = isCap ? Math.max(1, radius - 1) : radius
            const ringBlock = isCap ? BLACK_CONCRETE : RED_CONCRETE

            for (let dx = -curR; dx <= curR; dx++) {
                for (let dz = -curR; dz <= curR; dz++) {
                    // 四隅を削って丸い提灯シルエットにする
                    if (Math.abs(dx) === curR && Math.abs(dz) === curR && curR >= 2) {
                        continue
                    }
                    const isEdge = (Math.abs(dx) === curR || Math.abs(dz) === curR)
                    if (isCap) {
                        placeAt(ringBlock, cx + dx, y, cz + dz)
                    } else if (isEdge) {
                        // 正面と裏面に「雷門」「小舟町」を表す縦の墨線
                        if (dx === 0 && (dz === curR || dz === -curR) && y > minY && y < maxY) {
                            placeAt(BLACK_CONCRETE, cx + dx, y, cz + dz)
                        } else {
                            placeAt(RED_CONCRETE, cx + dx, y, cz + dz)
                        }
                    } else {
                        // 内部はグロウストーンで発光させる
                        placeAt(GLOWSTONE, cx + dx, y, cz + dz)
                    }
                }
            }
        }

        // 上下の金金具
        placeAt(GOLD_BLOCK, cx, minY - 1, cz)
        placeAt(GOLD_BLOCK, cx, maxY + 1, cz)
        // 吊り下げの金具
        placeAt(IRON_BARS, cx, maxY + 2, cz)
    }

    /**
     * 石灯籠を作成する
     */
    function buildStoneLantern(rx: number, baseY: number, rz: number): void {
        placeAt(COBBLESTONE, rx, baseY, rz)
        placeAt(STONE_BRICKS, rx, baseY + 1, rz)
        placeAt(GLOWSTONE, rx, baseY + 2, rz)
        placeAt(GRAY_CONCRETE, rx, baseY + 3, rz)
        // 笠（四方の小さな張り出し）
        placeAt(STONE_BRICKS, rx - 1, baseY + 3, rz)
        placeAt(STONE_BRICKS, rx + 1, baseY + 3, rz)
        placeAt(STONE_BRICKS, rx, baseY + 3, rz - 1)
        placeAt(STONE_BRICKS, rx, baseY + 3, rz + 1)
        placeAt(COBBLESTONE, rx, baseY + 4, rz)
    }

    /**
     * 境内を彩る桜または松・広葉樹を作成する
     */
    function buildTempleTree(rx: number, baseY: number, rz: number, isSakura: boolean): void {
        const leafMain = isSakura ? PINK_CONCRETE : LIME_CONCRETE
        const leafAccent = isSakura ? WHITE_CONCRETE : CYAN_CONCRETE

        // 幹
        fillBox(LOG_OAK, rx, baseY, rz, rx, baseY + 4, rz)

        // 樹冠（下層）
        for (let dx = -2; dx <= 2; dx++) {
            for (let dz = -2; dz <= 2; dz++) {
                if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
                    continue
                }
                const blk = (Math.abs(dx + dz) % 3 === 0) ? leafAccent : leafMain
                placeAt(blk, rx + dx, baseY + 3, rz + dz)
                placeAt(blk, rx + dx, baseY + 4, rz + dz)
            }
        }
        // 樹冠（上層）
        fillBox(leafMain, rx - 1, baseY + 5, rz - 1, rx + 1, baseY + 5, rz + 1)
        placeAt(leafAccent, rx, baseY + 6, rz)
        placeAt(leafMain, rx - 1, baseY + 6, rz)
        placeAt(leafMain, rx + 1, baseY + 6, rz)
        placeAt(leafMain, rx, baseY + 6, rz - 1)
        placeAt(leafMain, rx, baseY + 6, rz + 1)
    }

    /**
     * 1. 整地・石畳・境内広場・外塀を作成する
     */
    function buildGround(): void {
        // 上空を空気でクリア
        fillBox(AIR, AREA_MIN_X, AREA_MIN_Y, AREA_MIN_Z, AREA_MAX_X, AREA_MAX_Y, AREA_MAX_Z)

        // 全体の芝生ベース
        fillBox(GRASS, AREA_MIN_X, -1, AREA_MIN_Z, AREA_MAX_X, -1, AREA_MAX_Z)

        // 参道（雷門〜宝蔵門〜常香炉手前）の石畳
        fillBox(LIGHT_GRAY_CONCRETE, -5, -1, AREA_MAX_Z, 5, -1, -60)
        // 石畳の縁石
        fillBox(STONE, -5, -1, AREA_MAX_Z, -5, -1, -60)
        fillBox(STONE, 5, -1, AREA_MAX_Z, 5, -1, -60)
        // 横断する石レンガの装飾帯
        for (let z = 2; z >= -60; z -= 4) {
            fillBox(STONE_BRICKS, -4, -1, z, 4, -1, z)
        }

        // 本堂前の境内大広場
        fillBox(LIGHT_GRAY_CONCRETE, -29, -1, -48, 22, -1, -89)
        // 広場の石レンガ格子アクセント
        for (let z = -48; z >= -89; z -= 6) {
            fillBox(STONE_BRICKS, -29, -1, z, 22, -1, z)
        }
        for (let x = -28; x <= 22; x += 6) {
            fillBox(STONE_BRICKS, x, -1, -48, x, -1, -89)
        }

        // 五重塔と手水舎の周囲に芝生の植栽帯を作る
        fillBox(GRASS, -30, -1, -48, -15, -1, -62)
        fillBox(GRASS, 10, -1, -50, 21, -1, -61)

        // 外周の築地塀（西・東・北）
        // 西側
        fillBox(STONE_BRICKS, AREA_MIN_X, 0, -2, AREA_MIN_X, 0, AREA_MIN_Z)
        fillBox(WHITE_CONCRETE, AREA_MIN_X, 1, -2, AREA_MIN_X, 2, AREA_MIN_Z)
        fillBox(GRAY_CONCRETE, AREA_MIN_X, 3, -2, AREA_MIN_X, 3, AREA_MIN_Z)
        // 東側
        fillBox(STONE_BRICKS, AREA_MAX_X, 0, -2, AREA_MAX_X, 0, AREA_MIN_Z)
        fillBox(WHITE_CONCRETE, AREA_MAX_X, 1, -2, AREA_MAX_X, 2, AREA_MIN_Z)
        fillBox(GRAY_CONCRETE, AREA_MAX_X, 3, -2, AREA_MAX_X, 3, AREA_MIN_Z)
        // 北側（本堂裏）
        fillBox(STONE_BRICKS, AREA_MIN_X, 0, AREA_MIN_Z, AREA_MAX_X, 0, AREA_MIN_Z)
        fillBox(WHITE_CONCRETE, AREA_MIN_X, 1, AREA_MIN_Z, AREA_MAX_X, 2, AREA_MIN_Z)
        fillBox(GRAY_CONCRETE, AREA_MIN_X, 3, AREA_MIN_Z, AREA_MAX_X, 3, AREA_MIN_Z)

        // 南側（雷門左右の短い袖塀）
        fillBox(STONE_BRICKS, AREA_MIN_X, 0, -6, -9, 0, -6)
        fillBox(WHITE_CONCRETE, AREA_MIN_X, 1, -6, -9, 2, -6)
        fillBox(GRAY_CONCRETE, AREA_MIN_X, 3, -6, -9, 3, -6)
        fillBox(STONE_BRICKS, 9, 0, -6, AREA_MAX_X, 0, -6)
        fillBox(WHITE_CONCRETE, 9, 1, -6, AREA_MAX_X, 2, -6)
        fillBox(GRAY_CONCRETE, 9, 3, -6, AREA_MAX_X, 3, -6)
    }

    /**
     * 2. 雷門（風雷神門）を建築（中心: rx=0, rz=-6）
     */
    //% block="雷門を建てる"
    export function buildKaminarimon(): void {
        const cz = -6

        // 礎石（基壇）
        fillBox(STONE_BRICKS, -8, 0, cz - 3, -4, 0, cz + 3)
        fillBox(STONE_BRICKS, 4, 0, cz - 3, 8, 0, cz + 3)
        fillBox(STONE_BRICKS, -3, -1, cz - 3, 3, -1, cz + 3)

        // 朱色の柱（外枠・内枠）
        const pillarsX = [-8, -4, 4, 8]
        for (let i = 0; i < pillarsX.length; i++) {
            const px = pillarsX[i]
            fillBox(RED_CONCRETE, px, 1, cz - 2, px, 7, cz - 2)
            fillBox(RED_CONCRETE, px, 1, cz + 2, px, 7, cz + 2)
            // 柱下の石台座
            placeAt(STONE, px, 0, cz - 2)
            placeAt(STONE, px, 0, cz + 2)
        }

        // 左右の壁（白壁・朱の梁）
        fillBox(WHITE_CONCRETE, -8, 1, cz - 1, -8, 6, cz + 1)
        fillBox(WHITE_CONCRETE, 8, 1, cz - 1, 8, 6, cz + 1)
        fillBox(WHITE_CONCRETE, -7, 1, cz - 2, -5, 6, cz - 2)
        fillBox(WHITE_CONCRETE, 5, 1, cz - 2, 7, 6, cz - 2)
        // 風雷神像の背景壁
        fillBox(RED_CONCRETE, -8, 7, cz - 2, 8, 7, cz + 2)
        fillBox(WHITE_CONCRETE, -7, 5, cz + 2, -5, 6, cz + 2)
        fillBox(WHITE_CONCRETE, 5, 5, cz + 2, 7, 6, cz + 2)

        // 風神（東側 +X）と雷神（西側 -X）の象徴像と鉄格子
        fillBox(IRON_BARS, -7, 1, cz + 2, -5, 4, cz + 2)
        fillBox(IRON_BARS, 5, 1, cz + 2, 7, 4, cz + 2)
        // 雷神（西: 橙・黄）
        fillBox(ORANGE_CONCRETE, -6, 1, cz, -6, 3, cz)
        placeAt(YELLOW_CONCRETE, -6, 4, cz)
        placeAt(GOLD_BLOCK, -7, 3, cz)
        placeAt(GOLD_BLOCK, -5, 3, cz)
        placeAt(GLOWSTONE, -6, 5, cz + 1)
        // 風神（東: 緑・金）
        fillBox(LIME_CONCRETE, 6, 1, cz, 6, 3, cz)
        placeAt(YELLOW_CONCRETE, 6, 4, cz)
        placeAt(WHITE_CONCRETE, 7, 3, cz)
        placeAt(GOLD_BLOCK, 5, 3, cz)
        placeAt(GLOWSTONE, 6, 5, cz + 1)

        // 中央の通路を解放
        fillBox(AIR, -3, 0, cz - 3, 3, 6, cz + 3)

        // 大提灯（雷門のシンボル：下をくぐれる高さに調整）
        buildGiantLantern(0, 3, cz, 2, 4)

        // 屋根下の上部梁・扁額「雷門」
        fillBox(BLACK_CONCRETE, -2, 8, cz + 3, 2, 9, cz + 3)
        fillBox(GOLD_BLOCK, -3, 8, cz + 3, -3, 9, cz + 3)
        fillBox(GOLD_BLOCK, 3, 8, cz + 3, 3, 9, cz + 3)
        fillBox(GOLD_BLOCK, -3, 10, cz + 3, 3, 10, cz + 3)

        // 雷門の大屋根（入母屋）
        buildIrimoyaRoof(0, 8, cz, 10, 4, 6, true)

        // 提灯の下と門前を照らす明かり
        placeAt(blocks.blockByName("lantern"), -4, 6, cz + 3)
        placeAt(blocks.blockByName("lantern"), 4, 6, cz + 3)
    }

    /**
     * 3. 仲見世通りを建築（rz=-13..-33, 西 rx=-12..-6, 東 rx=+6..+12）
     */
    //% block="仲見世通りを建てる"
    export function buildNakamise(): void {
        const startZ = -13
        const endZ = -33
        const awningColors = [
            RED_CONCRETE,
            BLUE_CONCRETE,
            YELLOW_CONCRETE,
            WHITE_CONCRETE,
            ORANGE_CONCRETE
        ]
        const lanternBlock = blocks.blockByName("lantern")

        // 東西両側（side = -1: 西, +1: 東）
        const sides = [-1, 1]
        for (let s = 0; s < sides.length; s++) {
            const side = sides[s]
            const frontX = side === -1 ? -6 : 6
            const backX = side === -1 ? -12 : 12
            const midX = side === -1 ? -9 : 9
            const shopMinX = Math.min(frontX, backX)
            const shopMaxX = Math.max(frontX, backX)

            // 床・基礎
            fillBox(STONE_BRICKS, shopMinX, -1, startZ, shopMaxX, -1, endZ)
            fillBox(PLANKS_OAK, shopMinX + 1, 0, startZ, shopMaxX - 1, 0, endZ)

            // 背面壁（白壁）と南北端壁
            fillBox(WHITE_CONCRETE, backX, 0, startZ, backX, 3, endZ)
            fillBox(WHITE_CONCRETE, shopMinX, 0, startZ, shopMaxX, 3, startZ)
            fillBox(WHITE_CONCRETE, shopMinX, 0, endZ, shopMaxX, 3, endZ)

            // 5軒の店舗（4ブロックピッチ）
            for (let i = 0; i < 5; i++) {
                const zNorth = startZ - i * 4
                const zSouth = zNorth - 4
                const color = awningColors[(i + (side === 1 ? 2 : 0)) % awningColors.length]

                // 朱色の店舗柱
                fillBox(RED_CONCRETE, frontX, 0, zNorth, frontX, 3, zNorth)
                fillBox(RED_CONCRETE, backX, 0, zNorth, backX, 3, zNorth)
                // 仕切り壁
                fillBox(WHITE_CONCRETE, shopMinX, 0, zNorth, shopMaxX, 3, zNorth)
                // 正面カウンター
                fillBox(PLANKS_OAK, frontX, 0, zNorth - 1, frontX, 0, zSouth + 1)
                // 暖簾（のれん）
                fillBox(color, frontX, 3, zNorth - 1, frontX, 3, zSouth + 1)
                // 軒下の提灯（参道側）
                placeAt(lanternBlock, frontX - side, 2, zNorth - 2)
                // 店舗内の明かり
                placeAt(GLOWSTONE, midX, 3, zNorth - 2)
            }
            // 最終柱
            fillBox(RED_CONCRETE, frontX, 0, endZ, frontX, 3, endZ)

            // 連続する瓦屋根（参道側へ少し傾く片流れ風切妻）
            for (let step = 0; step < 3; step++) {
                const y = 4 + step
                if (step === 0) {
                    const eaveX = frontX - side
                    fillBox(GRAY_CONCRETE, Math.min(eaveX, backX), y, startZ + 1, Math.max(eaveX, backX), y, endZ - 1)
                    fillBox(BLACK_CONCRETE, eaveX, y, startZ + 1, eaveX, y, endZ - 1)
                } else if (step === 1) {
                    const rMinX = side === -1 ? -12 : 8
                    const rMaxX = side === -1 ? -8 : 12
                    fillBox(GRAY_CONCRETE, rMinX, y, startZ + 1, rMaxX, y, endZ - 1)
                } else {
                    const ridgeX = side === -1 ? -11 : 11
                    fillBox(BLACK_CONCRETE, ridgeX, y, startZ + 1, ridgeX, y, endZ - 1)
                }
            }
        }

        // 仲見世通りの入口・出口を飾る石灯籠
        buildStoneLantern(-5, 0, -11)
        buildStoneLantern(5, 0, -11)
        buildStoneLantern(-5, 0, -35)
        buildStoneLantern(5, 0, -35)
    }

    /**
     * 4. 宝蔵門（仁王門）を建築（中心: rx=0, rz=-42）
     * 南側には小舟町大提灯、北側背面には巨大な一対の「大わらじ」を備える
     */
    //% block="宝蔵門を建てる"
    export function buildHozomon(): void {
        const cz = -42
        const lanternBlock = blocks.blockByName("lantern")

        // 1階 礎石・基壇
        fillBox(STONE_BRICKS, -10, 0, cz - 4, -5, 0, cz + 4)
        fillBox(STONE_BRICKS, 5, 0, cz - 4, 10, 0, cz + 4)
        fillBox(STONE_BRICKS, -4, -1, cz - 4, 4, -1, cz + 4)

        // 1階 朱色の列柱
        const pillarsX = [-10, -5, 5, 10]
        for (let i = 0; i < pillarsX.length; i++) {
            const px = pillarsX[i]
            fillBox(RED_CONCRETE, px, 1, cz - 3, px, 7, cz - 3)
            fillBox(RED_CONCRETE, px, 1, cz + 3, px, 7, cz + 3)
            placeAt(STONE, px, 0, cz - 3)
            placeAt(STONE, px, 0, cz + 3)
        }

        // 1階 東西の壁・仁王像の間
        fillBox(WHITE_CONCRETE, -10, 1, cz - 2, -10, 6, cz + 2)
        fillBox(WHITE_CONCRETE, 10, 1, cz - 2, 10, 6, cz + 2)
        // 北面（背面）の白壁：大わらじを掛ける場所
        fillBox(WHITE_CONCRETE, -9, 1, cz - 3, -6, 6, cz - 3)
        fillBox(WHITE_CONCRETE, 6, 1, cz - 3, 9, 6, cz - 3)
        // 南面（正面）上部
        fillBox(WHITE_CONCRETE, -9, 5, cz + 3, -6, 6, cz + 3)
        fillBox(WHITE_CONCRETE, 6, 5, cz + 3, 9, 6, cz + 3)
        fillBox(IRON_BARS, -9, 1, cz + 3, -6, 4, cz + 3)
        fillBox(IRON_BARS, 6, 1, cz + 3, 9, 4, cz + 3)

        // 仁王像（阿形・吽形）
        fillBox(RED_CONCRETE, -7, 1, cz, -7, 3, cz)
        placeAt(ORANGE_CONCRETE, -7, 4, cz)
        placeAt(GLOWSTONE, -7, 5, cz + 2)
        fillBox(BROWN_CONCRETE, 7, 1, cz, 7, 3, cz)
        placeAt(ORANGE_CONCRETE, 7, 4, cz)
        placeAt(GLOWSTONE, 7, 5, cz + 2)

        // 1階 中央梁・通路
        fillBox(RED_CONCRETE, -10, 7, cz - 3, 10, 7, cz + 3)
        fillBox(AIR, -4, 0, cz - 4, 4, 6, cz + 4)

        // 南側中央の大提灯「小舟町」（下をくぐれる高さに調整）
        buildGiantLantern(0, 3, cz, 2, 4)

        // 北側背面の「大わらじ」一対（左: -7..-8, 右: +7..+8, rz = cz - 4）
        const warajiCenters = [-7, 7]
        for (let w = 0; w < warajiCenters.length; w++) {
            const wx = warajiCenters[w]
            const wz = cz - 4
            // 藁本体（黄色＋オーク木材）
            fillBox(YELLOW_CONCRETE, wx - 1, 1, wz, wx + 1, 5, wz)
            placeAt(PLANKS_OAK, wx - 1, 1, wz)
            placeAt(PLANKS_OAK, wx + 1, 1, wz)
            placeAt(PLANKS_OAK, wx, 2, wz)
            placeAt(PLANKS_OAK, wx, 4, wz)
            // つま先・かかとの丸み
            fillBox(YELLOW_CONCRETE, wx, 6, wz, wx, 6, wz)
            // 赤い鼻緒
            placeAt(RED_CONCRETE, wx, 5, wz - 1)
            placeAt(RED_CONCRETE, wx - 1, 4, wz - 1)
            placeAt(RED_CONCRETE, wx + 1, 4, wz - 1)
        }

        // 1階と2階の間の深い軒（腰屋根）
        buildIrimoyaRoof(0, 8, cz, 12, 5, 3, false)

        // 2階 回廊（高欄）と本体
        fillBox(RED_CONCRETE, -9, 10, cz - 3, 9, 10, cz + 3)
        fillBox(OAK_FENCE, -9, 11, cz - 3, 9, 11, cz - 3)
        fillBox(OAK_FENCE, -9, 11, cz + 3, 9, 11, cz + 3)
        fillBox(OAK_FENCE, -9, 11, cz - 3, -9, 11, cz + 3)
        fillBox(OAK_FENCE, 9, 11, cz - 3, 9, 11, cz + 3)

        // 2階 漆喰壁と格子扉
        fillBox(WHITE_CONCRETE, -8, 11, cz - 2, 8, 14, cz + 2)
        fillBox(RED_CONCRETE, -8, 11, cz - 2, -8, 14, cz - 2)
        fillBox(RED_CONCRETE, 8, 11, cz - 2, 8, 14, cz - 2)
        fillBox(RED_CONCRETE, -8, 11, cz + 2, -8, 14, cz + 2)
        fillBox(RED_CONCRETE, 8, 11, cz + 2, 8, 14, cz + 2)
        // 中央窓・扁額
        fillBox(BROWN_CONCRETE, -2, 11, cz + 2, 2, 13, cz + 2)
        fillBox(BROWN_CONCRETE, -2, 11, cz - 2, 2, 13, cz - 2)
        fillBox(BROWN_CONCRETE, -5, 11, cz + 2, -4, 13, cz + 2)
        fillBox(BROWN_CONCRETE, 4, 11, cz + 2, 5, 13, cz + 2)
        fillBox(GOLD_BLOCK, -1, 14, cz + 2, 1, 14, cz + 2)
        fillBox(RED_CONCRETE, -8, 14, cz - 2, 8, 14, cz + 2)

        // 上層大屋根（入母屋）
        buildIrimoyaRoof(0, 15, cz, 12, 5, 7, true)

        // 軒下の飾り灯籠
        placeAt(lanternBlock, -5, 6, cz + 4)
        placeAt(lanternBlock, 5, 6, cz + 4)
    }

    /**
     * 5. 常香炉・手水舎・境内庭園を作成する
     */
    function buildCourtyardFeatures(): void {
        // --- 常香炉（中心: rx=0, rz=-55） ---
        const jz = -55
        fillBox(STONE_BRICKS, -3, 0, jz - 3, 3, 0, jz + 3)
        // 四隅を切り落として八角形風に
        placeAt(LIGHT_GRAY_CONCRETE, -3, 0, jz - 3)
        placeAt(LIGHT_GRAY_CONCRETE, 3, 0, jz - 3)
        placeAt(LIGHT_GRAY_CONCRETE, -3, 0, jz + 3)
        placeAt(LIGHT_GRAY_CONCRETE, 3, 0, jz + 3)
        fillBox(STONE_BRICKS, -2, 1, jz - 2, 2, 1, jz + 2)
        // 青銅の大香炉と金縁
        fillBox(GRAY_CONCRETE, -1, 2, jz - 1, 1, 2, jz + 1)
        fillBox(BLACK_CONCRETE, -1, 3, jz - 1, 1, 3, jz + 1)
        placeAt(GOLD_BLOCK, -2, 2, jz)
        placeAt(GOLD_BLOCK, 2, 2, jz)
        placeAt(GOLD_BLOCK, 0, 2, jz - 2)
        placeAt(GOLD_BLOCK, 0, 2, jz + 2)
        // 焚き火で本物の線香の煙を立ち上らせる
        placeAt(blocks.blockByName("campfire"), 0, 3, jz)

        // --- 手水舎（中心: rx=+14, rz=-55） ---
        const tx = 14
        const tz = -55
        fillBox(STONE_BRICKS, tx - 3, 0, tz - 3, tx + 3, 0, tz + 3)
        // 4本の朱柱
        fillBox(RED_CONCRETE, tx - 2, 1, tz - 2, tx - 2, 3, tz - 2)
        fillBox(RED_CONCRETE, tx + 2, 1, tz - 2, tx + 2, 3, tz - 2)
        fillBox(RED_CONCRETE, tx - 2, 1, tz + 2, tx - 2, 3, tz + 2)
        fillBox(RED_CONCRETE, tx + 2, 1, tz + 2, tx + 2, 3, tz + 2)
        fillBox(RED_CONCRETE, tx - 2, 4, tz - 2, tx + 2, 4, tz + 2)
        // 石の水盤と水
        fillBox(STONE, tx - 1, 1, tz - 1, tx + 1, 1, tz + 1)
        placeAt(WATER, tx, 1, tz)
        placeAt(WATER, tx - 1, 1, tz)
        placeAt(WATER, tx + 1, 1, tz)
        placeAt(WATER, tx, 1, tz - 1)
        placeAt(WATER, tx, 1, tz + 1)
        // 水盤の縁石を復活させて中央だけ水にする
        placeAt(STONE, tx - 1, 1, tz)
        placeAt(STONE, tx + 1, 1, tz)
        placeAt(STONE, tx, 1, tz - 1)
        placeAt(STONE, tx, 1, tz + 1)
        // 手水舎の屋根（宝形造）
        buildIrimoyaRoof(tx, 5, tz, 4, 4, 3, false)

        // --- 境内の石灯籠 ---
        buildStoneLantern(-6, 0, -52)
        buildStoneLantern(6, 0, -52)
        buildStoneLantern(-6, 0, -58)
        buildStoneLantern(6, 0, -58)
        buildStoneLantern(-10, 0, -64)
        buildStoneLantern(10, 0, -64)

        // --- 桜と松の植栽（建物と干渉しない位置） ---
        buildTempleTree(20, 0, -53, true)
        buildTempleTree(21, 0, -60, false)
        buildTempleTree(23, 0, -72, true)
        buildTempleTree(23, 0, -84, false)
        buildTempleTree(-28, 0, -74, true)
        buildTempleTree(-28, 0, -85, false)
        buildTempleTree(18, 0, -20, true)
        buildTempleTree(-18, 0, -20, true)
        buildTempleTree(18, 0, -30, false)
        buildTempleTree(-18, 0, -30, false)
    }

    /**
     * 6. 五重塔を建築（中心: rx=-22, rz=-55）
     */
    //% block="五重塔を建てる"
    export function buildGojunoto(): void {
        const cx = -22
        const cz = -55

        // 基壇（高さ4ブロック）
        fillBox(STONE_BRICKS, cx - 6, 0, cz - 6, cx + 6, 2, cz + 6)
        fillBox(STONE, cx - 6, 3, cz - 6, cx + 6, 3, cz + 6)
        fillBox(RED_CONCRETE, cx - 5, 4, cz - 5, cx + 5, 4, cz + 5)

        // 基壇の高欄（朱色の手すり）
        fillBox(OAK_FENCE, cx - 6, 4, cz - 6, cx + 6, 4, cz - 6)
        fillBox(OAK_FENCE, cx - 6, 4, cz + 6, cx + 6, 4, cz + 6)
        fillBox(OAK_FENCE, cx - 6, 4, cz - 6, cx - 6, 4, cz + 6)
        fillBox(OAK_FENCE, cx + 6, 4, cz - 6, cx + 6, 4, cz + 6)
        // 東側の石段
        for (let step = 0; step < 4; step++) {
            const sx = cx + 6 + (4 - step)
            fillBox(STONE_BRICKS, sx, 0, cz - 2, sx, step, cz + 2)
        }
        fillBox(AIR, cx + 6, 4, cz - 2, cx + 6, 4, cz + 2)

        // 5層の塔身と屋根
        const coreRadii = [4, 3, 3, 2, 2]
        const eaveRadii = [6, 5, 5, 4, 4]
        let curY = 5

        for (let tier = 0; tier < 5; tier++) {
            const cr = coreRadii[tier]
            const er = eaveRadii[tier]

            // 塔身の壁（漆喰＋朱柱＋扉）
            fillBox(WHITE_CONCRETE, cx - cr, curY, cz - cr, cx + cr, curY + 3, cz + cr)
            // 四隅の朱柱
            fillBox(RED_CONCRETE, cx - cr, curY, cz - cr, cx - cr, curY + 3, cz - cr)
            fillBox(RED_CONCRETE, cx + cr, curY, cz - cr, cx + cr, curY + 3, cz - cr)
            fillBox(RED_CONCRETE, cx - cr, curY, cz + cr, cx - cr, curY + 3, cz + cr)
            fillBox(RED_CONCRETE, cx + cr, curY, cz + cr, cx + cr, curY + 3, cz + cr)
            // 四方の中央扉
            fillBox(BROWN_CONCRETE, cx, curY, cz - cr, cx, curY + 2, cz - cr)
            fillBox(BROWN_CONCRETE, cx, curY, cz + cr, cx, curY + 2, cz + cr)
            fillBox(BROWN_CONCRETE, cx - cr, curY, cz, cx - cr, curY + 2, cz)
            fillBox(BROWN_CONCRETE, cx + cr, curY, cz, cx + cr, curY + 2, cz)
            // 軒下の朱色斗栱（ときょう）風バンド
            fillBox(RED_CONCRETE, cx - cr, curY + 3, cz - cr, cx + cr, curY + 3, cz + cr)
            // 内部の明かり（窓代わりに光る）
            placeAt(GLOWSTONE, cx, curY + 2, cz - cr)
            placeAt(GLOWSTONE, cx, curY + 2, cz + cr)
            placeAt(GLOWSTONE, cx - cr, curY + 2, cz)
            placeAt(GLOWSTONE, cx + cr, curY + 2, cz)

            // 縁側手すり（2層目以上）
            if (tier > 0) {
                fillBox(OAK_FENCE, cx - cr - 1, curY, cz - cr - 1, cx + cr + 1, curY, cz - cr - 1)
                fillBox(OAK_FENCE, cx - cr - 1, curY, cz + cr + 1, cx + cr + 1, curY, cz + cr + 1)
                fillBox(OAK_FENCE, cx - cr - 1, curY, cz - cr - 1, cx - cr - 1, curY, cz + cr + 1)
                fillBox(OAK_FENCE, cx + cr + 1, curY, cz - cr - 1, cx + cr + 1, curY, cz + cr + 1)
            }

            // 軒と屋根（2段の緩やかな瓦＋反り）
            const roofY = curY + 4
            fillBox(GRAY_CONCRETE, cx - er, roofY, cz - er, cx + er, roofY, cz + er)
            fillBox(BLACK_CONCRETE, cx - er, roofY, cz - er, cx + er, roofY, cz - er)
            fillBox(BLACK_CONCRETE, cx - er, roofY, cz + er, cx + er, roofY, cz + er)
            fillBox(BLACK_CONCRETE, cx - er, roofY, cz - er, cx - er, roofY, cz + er)
            fillBox(BLACK_CONCRETE, cx + er, roofY, cz - er, cx + er, roofY, cz + er)
            // 四隅の反り
            placeAt(BLACK_CONCRETE, cx - er - 1, roofY + 1, cz - er - 1)
            placeAt(BLACK_CONCRETE, cx + er + 1, roofY + 1, cz - er - 1)
            placeAt(BLACK_CONCRETE, cx - er - 1, roofY + 1, cz + er + 1)
            placeAt(BLACK_CONCRETE, cx + er + 1, roofY + 1, cz + er + 1)

            // 屋根2段目（面はグレー瓦、四隅に黒瓦のアクセント）
            fillBox(GRAY_CONCRETE, cx - er + 1, roofY + 1, cz - er + 1, cx + er - 1, roofY + 1, cz + er - 1)
            placeAt(BLACK_CONCRETE, cx - er + 1, roofY + 1, cz - er + 1)
            placeAt(BLACK_CONCRETE, cx + er - 1, roofY + 1, cz - er + 1)
            placeAt(BLACK_CONCRETE, cx - er + 1, roofY + 1, cz + er - 1)
            placeAt(BLACK_CONCRETE, cx + er - 1, roofY + 1, cz + er - 1)

            curY += 6
        }

        // 最上層（露盤・宝珠・相輪）
        fillBox(GRAY_CONCRETE, cx - 2, curY, cz - 2, cx + 2, curY, cz + 2)
        fillBox(BLACK_CONCRETE, cx - 1, curY + 1, cz - 1, cx + 1, curY + 1, cz + 1)
        // 金色の相輪（九輪・水煙・宝珠）
        fillBox(GOLD_BLOCK, cx, curY + 2, cz, cx, curY + 9, cz)
        placeAt(IRON_BARS, cx - 1, curY + 5, cz)
        placeAt(IRON_BARS, cx + 1, curY + 5, cz)
        placeAt(IRON_BARS, cx, curY + 5, cz - 1)
        placeAt(IRON_BARS, cx, curY + 5, cz + 1)
        placeAt(GOLD_BLOCK, cx, curY + 10, cz)
    }

    /**
     * 7. 本堂（観音堂）を建築（中心: rx=0, rz=-77）
     */
    //% block="本堂を建てる"
    export function buildHondo(): void {
        const cz = -77
        const lanternBlock = blocks.blockByName("lantern")

        // 巨大石基壇（rx=-17..+17, rz=-66..-88, ry=0..4）
        fillBox(STONE_BRICKS, -17, 0, cz - 11, 17, 3, cz + 11)
        fillBox(STONE, -17, 4, cz - 11, 17, 4, cz + 11)
        // 内床（木床）
        fillBox(PLANKS_OAK, -14, 4, cz - 8, 14, 4, cz + 8)

        // 基壇外周の朱色高欄
        fillBox(OAK_FENCE, -17, 5, cz - 11, 17, 5, cz - 11)
        fillBox(OAK_FENCE, -17, 5, cz + 11, -7, 5, cz + 11)
        fillBox(OAK_FENCE, 7, 5, cz + 11, 17, 5, cz + 11)
        fillBox(OAK_FENCE, -17, 5, cz - 11, -17, 5, cz + 11)
        fillBox(OAK_FENCE, 17, 5, cz - 11, 17, 5, cz + 11)

        // 正面大階段（rx=-6..+6, rz=-61..-65）
        for (let step = 0; step < 5; step++) {
            const sz = -61 - step
            fillBox(STONE_BRICKS, -6, 0, sz, 6, step, sz)
            // 階段両脇の手すり石
            placeAt(RED_CONCRETE, -6, step + 1, sz)
            placeAt(RED_CONCRETE, 6, step + 1, sz)
        }
        // 正面の出入口を手すりから解放
        fillBox(AIR, -5, 5, cz + 11, 5, 11, cz + 11)

        // 外陣の壁体（白壁と上部朱梁）
        fillHollowBox(WHITE_CONCRETE, -14, 5, cz - 8, 14, 12, cz + 8)
        fillBox(AIR, -13, 5, cz - 7, 13, 11, cz + 7)
        // 内部床と天井（格天井＋間接照明）
        fillBox(PLANKS_OAK, -13, 4, cz - 7, 13, 4, cz + 7)
        fillBox(BROWN_CONCRETE, -13, 12, cz - 7, 13, 12, cz + 7)
        for (let gx = -10; gx <= 10; gx += 4) {
            for (let gz = cz - 5; gz <= cz + 5; gz += 4) {
                placeAt(GLOWSTONE, gx, 12, gz)
            }
        }

        // 外周回廊の朱柱（列柱）
        const colX = [-16, -12, -8, -4, 4, 8, 12, 16]
        for (let i = 0; i < colX.length; i++) {
            fillBox(RED_CONCRETE, colX[i], 5, cz + 10, colX[i], 12, cz + 10)
            fillBox(RED_CONCRETE, colX[i], 5, cz - 10, colX[i], 12, cz - 10)
        }
        const colZ = [cz - 8, cz - 4, cz, cz + 4, cz + 8]
        for (let j = 0; j < colZ.length; j++) {
            fillBox(RED_CONCRETE, -16, 5, colZ[j], -16, 12, colZ[j])
            fillBox(RED_CONCRETE, 16, 5, colZ[j], 16, 12, colZ[j])
        }
        // 外壁の格子戸・装飾
        fillBox(RED_CONCRETE, -14, 5, cz + 8, 14, 5, cz + 8)
        fillBox(RED_CONCRETE, -14, 11, cz + 8, 14, 12, cz + 8)
        fillBox(RED_CONCRETE, -14, 11, cz - 8, 14, 12, cz - 8)
        fillBox(BROWN_CONCRETE, -11, 5, cz + 8, -7, 9, cz + 8)
        fillBox(BROWN_CONCRETE, 7, 5, cz + 8, 11, 9, cz + 8)
        // 正面の大きな入口を開口
        fillBox(AIR, -5, 5, cz + 8, 5, 10, cz + 8)
        fillBox(RED_CONCRETE, -6, 5, cz + 8, -6, 11, cz + 8)
        fillBox(RED_CONCRETE, 6, 5, cz + 8, 6, 11, cz + 8)

        // --- 本堂内部：賽銭箱と黄金の内陣（宮殿） ---
        // 大賽銭箱（rx=-4..+4, rz=-70..-69）
        fillBox(BROWN_CONCRETE, -4, 5, cz + 7, 4, 6, cz + 8)
        fillBox(IRON_BARS, -3, 6, cz + 7, 3, 6, cz + 7)
        fillBox(PLANKS_OAK, -3, 6, cz + 8, 3, 6, cz + 8)

        // 参拝の仕切り格子
        fillBox(OAK_FENCE, -10, 5, cz - 1, -6, 6, cz - 1)
        fillBox(OAK_FENCE, 6, 5, cz - 1, 10, 6, cz - 1)

        // 黄金の宮殿（内陣: rx=-5..+5, rz=-80..-84）
        fillBox(BLOCK_OF_QUARTZ, -5, 5, cz - 7, 5, 5, cz - 3)
        fillBox(RED_CONCRETE, -5, 6, cz - 7, 5, 6, cz - 3)
        fillBox(GOLD_BLOCK, -4, 7, cz - 6, 4, 10, cz - 4)
        fillBox(AIR, -2, 7, cz - 4, 2, 9, cz - 4)
        fillBox(GLOWSTONE, -1, 8, cz - 5, 1, 9, cz - 5)
        placeAt(GOLD_BLOCK, 0, 7, cz - 5)
        placeAt(GOLD_BLOCK, -3, 11, cz - 5)
        placeAt(GOLD_BLOCK, 3, 11, cz - 5)
        fillBox(GOLD_BLOCK, -2, 11, cz - 5, 2, 11, cz - 5)

        // 本堂の軒裏ビーム
        fillBox(RED_CONCRETE, -16, 13, cz - 10, 16, 13, cz + 10)

        // 巨大入母屋屋根（ry=14..28）
        buildIrimoyaRoof(0, 14, cz, 19, 12, 15, true)

        // 正面の向拝（こうはい）張り出し屋根と大提灯
        fillBox(RED_CONCRETE, -6, 5, cz + 12, -6, 10, cz + 12)
        fillBox(RED_CONCRETE, 6, 5, cz + 12, 6, 10, cz + 12)
        fillBox(RED_CONCRETE, -6, 10, cz + 11, 6, 10, cz + 12)
        fillBox(GRAY_CONCRETE, -7, 11, cz + 10, 7, 11, cz + 14)
        fillBox(GRAY_CONCRETE, -6, 12, cz + 10, 6, 12, cz + 13)
        fillBox(BLACK_CONCRETE, -7, 11, cz + 14, 7, 11, cz + 14)
        fillBox(GOLD_BLOCK, -2, 10, cz + 12, 2, 11, cz + 12)
        buildGiantLantern(0, 6, cz + 12, 1, 3)

        // 正面回廊の吊り灯籠
        placeAt(lanternBlock, -12, 9, cz + 10)
        placeAt(lanternBlock, 12, 9, cz + 10)
        placeAt(lanternBlock, -8, 9, cz + 10)
        placeAt(lanternBlock, 8, 9, cz + 10)
    }

    /**
     * 浅草寺の境内全体を順番に建築する
     */
    //% block="浅草寺を全部建てる"
    export function buildAll(): void {
        setOriginFromPlayer()
        player.say("浅草寺の建築を開始します...")

        // 1. 整地・石畳・外塀（エリア中央付近に段階移動しながら安全に実行）
        moveToLoadChunk(0, 10, -20)
        player.say("1/7 境内を整地して石畳を敷いています...")
        buildGround()

        // 2. 雷門
        moveToLoadChunk(0, 6, -6)
        player.say("2/7 雷門を建てています...")
        buildKaminarimon()

        // 3. 仲見世通り
        moveToLoadChunk(0, 6, -24)
        player.say("3/7 仲見世通りを建てています...")
        buildNakamise()

        // 4. 宝蔵門
        moveToLoadChunk(0, 10, -42)
        player.say("4/7 宝蔵門と大わらじを建てています...")
        buildHozomon()

        // 5. 常香炉・手水舎・庭園
        moveToLoadChunk(0, 8, -55)
        player.say("5/7 常香炉・手水舎・庭園を作っています...")
        buildCourtyardFeatures()

        // 6. 五重塔
        moveToLoadChunk(-22, 14, -55)
        player.say("6/7 五重塔を建てています...")
        buildGojunoto()

        // 7. 本堂
        moveToLoadChunk(0, 14, -77)
        player.say("7/7 本堂を建てています...")
        buildHondo()

        // 完成後、雷門の正面へ移動
        player.teleport(at(0, 1, 3))
        player.say("浅草寺が完成しました！ようこそ浅草寺へ！")
    }

    /**
     * 単体コマンド用: 雷門をプレイヤーの目の前に建築
     */
    export function buildKaminarimonHere(): void {
        setOriginFromPlayer()
        oz -= 4
        fillBox(AIR, -12, 0, -12, 12, 18, 0)
        fillBox(GRASS, -12, -1, -12, 12, -1, 0)
        fillBox(LIGHT_GRAY_CONCRETE, -5, -1, -12, 5, -1, 0)
        buildKaminarimon()
        player.say("雷門を建てました！")
    }

    /**
     * 単体コマンド用: 仲見世通りをプレイヤーの目の前に建築
     */
    export function buildNakamiseHere(): void {
        setOriginFromPlayer()
        oz += 8
        fillBox(AIR, -15, 0, -37, 15, 10, -10)
        fillBox(GRASS, -15, -1, -37, 15, -1, -10)
        fillBox(LIGHT_GRAY_CONCRETE, -5, -1, -37, 5, -1, -10)
        buildNakamise()
        player.say("仲見世通りを建てました！")
    }

    /**
     * 単体コマンド用: 宝蔵門をプレイヤーの目の前に建築
     */
    export function buildHozomonHere(): void {
        setOriginFromPlayer()
        oz += 30
        fillBox(AIR, -14, 0, -50, 14, 26, -34)
        fillBox(GRASS, -14, -1, -50, 14, -1, -34)
        fillBox(LIGHT_GRAY_CONCRETE, -6, -1, -50, 6, -1, -34)
        buildHozomon()
        player.say("宝蔵門を建てました！")
    }

    /**
     * 単体コマンド用: 五重塔をプレイヤーの目の前に建築
     */
    export function buildGojunotoHere(): void {
        setOriginFromPlayer()
        ox += 22
        oz += 43
        fillBox(AIR, -31, 0, -64, -12, 47, -46)
        fillBox(GRASS, -31, -1, -64, -12, -1, -46)
        buildGojunoto()
        player.say("五重塔を建てました！")
    }

    /**
     * 単体コマンド用: 本堂をプレイヤーの目の前に建築
     */
    export function buildHondoHere(): void {
        setOriginFromPlayer()
        oz += 58
        fillBox(AIR, -22, 0, -92, 22, 34, -59)
        fillBox(GRASS, -22, -1, -92, 22, -1, -59)
        buildHondo()
        player.say("本堂を建てました！")
    }

    /**
     * 浅草寺エリアを更地に戻す
     */
    //% block="浅草寺を消す"
    export function clearAll(): void {
        setOriginFromPlayer()
        player.say("浅草寺エリアを更地に戻しています...")
        fillBox(AIR, AREA_MIN_X, AREA_MIN_Y, AREA_MIN_Z, AREA_MAX_X, AREA_MAX_Y, AREA_MAX_Z)
        fillBox(GRASS, AREA_MIN_X, -1, AREA_MIN_Z, AREA_MAX_X, -1, AREA_MAX_Z)
        player.say("更地に戻しました。")
    }
}

// チャットコマンド登録
player.onChat("sensoji", function () {
    sensoji.buildAll()
})

player.onChat("kaminarimon", function () {
    sensoji.buildKaminarimonHere()
})

player.onChat("nakamise", function () {
    sensoji.buildNakamiseHere()
})

player.onChat("hozomon", function () {
    sensoji.buildHozomonHere()
})

player.onChat("gojunoto", function () {
    sensoji.buildGojunotoHere()
})

player.onChat("hondo", function () {
    sensoji.buildHondoHere()
})

player.onChat("clear_sensoji", function () {
    sensoji.clearAll()
})
