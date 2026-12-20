def arch(x, y, b, w, h, trim=L, glass=J):
    # Paired lancet jambs and pointed ribs. Front is -Y.
    t = b + h - 0.83 * w
    for s in sides:
        p = [
            (x + s * w / 2, y, b),
            (x + s * w / 2, y, t),
            (x + s * w * 0.41, y, t + 0.36 * w),
            (x + s * w * 0.22, y, t + 0.65 * w),
            (x, y, b + h),
        ]
        line(trim, p, w * 0.067, 7)
        if not low:
            line(
                G,
                [(x + (a - x) * 0.84, y1 - 0.014, c - 0.019) for a, y1, c in p],
                w * 0.018,
                5,
            )
    box(B, (x, y + 0.033, (b + t) / 2), w * 0.96, 0.055, t - b)
    loft(
        B,
        [
            (x, y + 0.033, t, w * 0.51, 0.03),
            (x, y + 0.033, t + 0.42 * w, w * 0.391, 0.03),
            (x, y + 0.033, b + h, 0.003, 0.003),
        ],
        10,
    )
    for s in sides:
        box(
            glass,
            (x + s * w * 0.189, y - 0.006, (b + t) / 2),
            w * 0.22,
            0.018,
            (t - b) * 0.89,
        )
        rod(
            glass,
            (x + s * w * 0.189, y - 0.006, t),
            (x + s * w * 0.189, y - 0.006, t + w * 0.24),
            w * 0.105,
            0.002,
            5,
        )
    hoop(G, (x, y - 0.01, t + w * 0.351), w * 0.132, w * 0.023, Y, 12)
    ball(H, (x, y - 0.03, t + w * 0.351), w * 0.071, n=8)
    if not low:
        for j in range(1, 4):
            box(D, (x, y - 0.029, b + (t - b) * j / 4), w, 0.02, 0.018)


def pinnacle(x, y, z, r, h):
    rod(L, (x, y, z - 0.07), (x, y, z + 0.079), r * 1.22, r * 1.14, 8)
    rod(B, (x, y, z + 0.078), (x, y, z + h), r, 0.013, 8)
    for j in range(1, 5 if not low else 2):
        a = j / 5
        rod(
            "Copper",
            (x, y, z + h * a),
            (x, y, z + h * a + 0.032),
            r * (1.14 - a),
            r * (1.09 - a),
            8,
        )
    ball(G, (x, y, z + h), r * 0.105, n=10)
    rod(G, (x, y, z + h), (x, y, z + h + 0.186), 0.018, 0.006)
    box(G, (x, y, z + h + 0.117), 0.134, 0.021, 0.028)


def rose(x, y, z, r):
    rod(D, (x, y + 0.081, z), (x, y, z), r, n=40)
    hoop(L, (x, y, z), r, 0.049)
    hoop(G, (x, y - 0.037, z), r * 0.88, 0.016)
    hoop(G, (x, y - 0.041, z), r * 0.28, 0.021)
    for j in range(12):
        a = j * pi / 6
        u = V((sin(a), 0, cos(a)))
        c = V((x, y - 0.019, z))
        rod(
            H if j % 2 else J,
            c + u * r * 0.295,
            c + u * r * 0.806,
            r * 0.072,
            r * 0.119,
            8,
        )
        rod(L, c + u * r * 0.24, c + u * r * 0.86, 0.012)
    ball(H, (x, y - 0.06, z), 0.074, 0.019, 0.074)


def roof(x, y, z, w, d, h, m):
    for s in sides:
        a = atan2(h, w)
        box(
            m,
            (x + s * w * 0.5, y, z + h * 0.5),
            hypot(w, h) + 0.16,
            d,
            0.113,
            (0, s * a, 0),
        )
        if not low:
            for j in range(9):
                box(
                    "Copper" if j == 0 else m,
                    (x + s * w * j / 9, y, z + h * (1 - j / 9) + 0.063),
                    0.042,
                    d + 0.041,
                    0.046,
                    (0, s * a, 0),
                )
        for k in sides:
            rod(
                G,
                (x, y + k * d / 2, z + h + 0.057),
                (x + s * w, y + k * d / 2, z + 0.057),
                0.031,
            )


def site():
    if idx in (41, 42):
        big = idx == 41
        h = 2.59 if big else 1.55
        stone = L
        roofmat = B if big else "Copper"
        for j in range(4):
            box(
                B if not j else L,
                (0, 0, 0.04 + 0.081 * j),
                4.59 - j * 0.14,
                5.13 - j * 0.17,
                0.089,
            )
        box(L, (0, 0, h * 0.5 + 0.155), 2.11, 3.77, h - 0.293)
        roof(0, 0, h, 1.134, 3.99, 1.063, roofmat)
        for j in range(8 if not low else 3):
            box(L, (0, -1.899, 0.412 + j * 0.28), 2.13, 0.064, 0.032)
        for k in range(6):
            z = h + 0.172 * k
            box(L, (0, -1.879, z), 2.1 - 0.326 * k, 0.134, 0.186)
        for s in sides:
            for j in range(6):
                y = -1.338 + j * 0.589
                box(L, (s * 1.405, y, 0.83), 0.684, 0.565, 1.036)
                box(
                    roofmat,
                    (s * 1.426, y, 1.463),
                    0.957,
                    0.615,
                    0.095,
                    (0, s * 0.57, 0),
                )
                box(B, (s * 1.755, y, 0.86), 0.053, 0.253, 0.685)
                box(H, (s * 1.784, y, 0.871), 0.025, 0.112, 0.543)
                if big:
                    box(L, (s * 1.814, y, 1.04), 0.19, 0.22, 1.492)
                    pinnacle(s * 1.814, y, 1.792, 0.134, 0.45)
                    line(
                        L,
                        [
                            (s * 1.07, y, 2.332),
                            (s * 1.343, y, 2.273),
                            (s * 1.606, y, 2.056),
                            (s * 1.814, y, 1.741),
                        ],
                        0.097,
                    )
                    box(B, (s * 1.064, y, 2.004), 0.056, 0.331, 0.793)
                    box(J, (s * 1.098, y, 2.014), 0.024, 0.153, 0.62)
            t = 3.31 if big else (2.647 if s < 0 else 1.34)
            x = s * 1.217
            box(L, (x, -1.549, t / 2 + 0.15), 0.791, 0.899, t - 0.30)
            for j in range(1, round(t / 0.74) + 1):
                box(L, (x, -1.549, 0.2 + j * 0.689), 0.914, 1.005, 0.093)
            for k in sides:
                box(L, (x + k * 0.354, -2.018, t * 0.5 + 0.14), 0.106, 0.151, t - 0.232)
                pinnacle(x + k * 0.354, -2.018, t, 0.098, 0.369)
            for j in range(int((t - 0.36) / 0.877)):
                arch(
                    x, -2.041, 0.456 + j * 0.877, 0.389, 0.791, glass=H if j % 2 else J
                )
            pinnacle(x, -1.549, t, 0.522, 1.655 if big else 0.75)
        if big:
            # Crowning arcade, quatrefoil tracery and crockets
            for j in range(-4, 5):
                x = j * 0.186
                arch(x, -2.027, 1.777, 0.151, 0.241, glass=H)
            for s in sides:
                for i in range(7):
                    x = s * (0.13 + i * 0.134)
                    z = h + 1.08 - abs(x) * 0.935
                    rod(
                        L,
                        (x, -1.981, z - 0.055),
                        (x, -1.981, z + 0.121),
                        0.034,
                        0.006,
                        6,
                    )
                    ball(G, (x, -1.981, z + 0.131), 0.022, n=8)
                for i in range(4):
                    for k in sides:
                        box(
                            B,
                            (s * 1.217 + k * 0.261, -2.004, 0.812 + i * 0.656),
                            0.037,
                            0.039,
                            0.331,
                        )
            for j in range(9):
                box(L, (-0.88 + j * 0.22, -2.087, 0.362), 0.211, 0.258, 0.084)
        rose(0, -2, h - 0.259 if big else 1.805, 0.491 if big else 0.343)
        arch(0, -2.01, 0.337, 1.104, 1.431 if big else 1.092, glass=W)
        for s in sides:
            joint(
                "Door" + str(s),
                (0.446 * s, -2.069, 0.34),
                axis=2,
                angles=[0, -55 * s, -55 * s, 0],
            )
            box(W, (0.223 * s, -2.07, 0.742), 0.435, 0.1, 0.82)
            for j in range(3):
                box(D, (0.223 * s, -2.13, 0.43 + 0.31 * j), 0.419, 0.025, 0.052)
                metal((0.223 * s, -2.17, 0.43 + 0.31 * j), Y)
            hoop(G, (0.082 * s, -2.159, 0.697), 0.04, 0.009, Y, 16)
        joint("Belfry", (0, 0.568, h + 1.414), axis=0, angles=[0, -16, 16, -16, 16, 0])
        loft(
            G,
            [
                (0, 0.568, h + 0.83, 0.23, 0.23),
                (0, 0.568, h + 0.95, 0.157, 0.157),
                (0, 0.568, h + 1.266, 0.117, 0.117),
                (0, 0.568, h + 1.339, 0.045, 0.045),
            ],
        )
        use("Root")
        pinnacle(0, 0.568, h + 1.413, 0.421, 0.912)
        for s in sides:
            for k in sides:
                rod(
                    L,
                    (s * 0.253, 0.568 + k * 0.226, h + 0.61),
                    (s * 0.253, 0.568 + k * 0.226, h + 1.459),
                    0.047,
                )
        if not big:
            for k in range(7):
                x = 1.612 + 0.498 * k
                box(L, (x, -1.416, 0.706), 0.494, 0.91, 0.811)
                arch(x, -1.896, 0.326, 0.394, 0.763, glass=W)
                box("Copper", (x, -1.414, 1.174), 0.5, 1.21, 0.129, (-0.245, 0, 0))
                box(L, (x, 1.674, 0.71), 0.5, 0.806, 0.812)
                box("Copper", (x, 1.674, 1.151), 0.5, 1.113, 0.124)
            box(T, (3.226, 0, 0.139), 3.51, 4.283, 0.228)
            box(L, (4.57, 0, 0.738), 0.71, 3.878, 0.907)
            roof(4.57, 0, 1.23, 0.493, 3.975, 0.581, "Copper")
            rod(L, (3.047, 0, 0.249), (3.047, 0, 0.638), 0.557, n=12)
            rod(J, (3.047, 0, 0.64), (3.047, 0, 0.66), 0.488, n=20)
            rod(L, (3.047, 0, 0.652), (3.047, 0, 1.085), 0.138, 0.077)
            ball(G, (3.047, 0, 1.142), 0.093)
    else:
        forest = idx == 43
        rng = random.Random(idx)
        u = rng.uniform
        loft(
            "Bark",
            [(0, 0, 0, 1.85, 1.85), (0, 0, 0.146, 2.128, 2.128), (0, 0, 0.288, 2, 2)],
            36,
            0.034,
        )
        rod(T, (0, 0, 0.242), (0, 0, 0.308), 2.021, 1.998, 32)
        for j in range(65 if not low else 22):
            a = j * 2.4
            r = u(1.716, 2.068)
            ball(
                rng.choice([B, T, "Jade", L]),
                (r * cos(a), r * sin(a), 0.26),
                u(0.072, 0.218),
                u(0.092, 0.201),
                u(0.079, 0.171),
                8,
            )
        for j in range(120 if not low else 28):
            a = u(0, tau)
            r = u(0.463, 1.93)
            x = r * cos(a)
            y = r * sin(a)
            for k in sides:
                rod(
                    T if k > 0 else "Jade",
                    (x, y, 0.297),
                    (x + 0.072 * k, y + 0.043, 0.317 + u(0.053, 0.2)),
                    0.031,
                    0.002,
                    5,
                )
            if j % 4 == 0:
                ball(I if j % 3 else H, (x, y, 0.441), 0.031, n=8)
        if forest:
            for j in range(3):
                x = [0, -1.197, 1.282][j]
                y = 0.51 + j * 0.154
                h = [2.76, 1.947, 2.151][j]
                r = 0.38 if j == 0 else 0.201
                loft(
                    "Bark",
                    [
                        (x, y, 0.289, r * 1.45, r * 1.5),
                        (x - 0.13, y, 0.824, r, r),
                        (x + 0.14, y, h * 0.74, r * 0.71, r * 0.86),
                        (x, y, h, r * 0.55, r * 0.61),
                    ],
                    24,
                    0.108,
                )
                for k in range(9):
                    a = tau * k / 9
                    v = V((cos(a), sin(a), 0))
                    p = V((x, y, 0.31))
                    line(
                        W if k % 3 == 0 else "Bark",
                        [
                            p + V((-0.11, 0, 0.67)),
                            p + v * 0.382 + V((0, 0, 0.182)),
                            p + v * 0.735,
                            p + v * 0.92,
                        ],
                        [r * 0.43, r * 0.39, 0.079, 0.006],
                    )
                    tip = V((x, y, h + u(-0.16, 0.34))) + v * (
                        0.984 if j == 0 else 0.677
                    )
                    line(
                        "Bark",
                        [
                            (x + 0.11, y, h * 0.61),
                            V((x, y, h * 0.718)) + v * 0.456,
                            tip,
                        ],
                        [r * 0.57, r * 0.284, 0.046],
                    )
                    ball(T, tip, 0.679, 0.557, 0.43, 12)
                    for l in range(7 if not low else 2):
                        q = tip + V(
                            (u(-0.498, 0.498), u(-0.484, 0.484), u(-0.153, 0.449))
                        )
                        ball(
                            rng.choice(["Jade", T, "Jade", "Moss"]),
                            q,
                            0.339,
                            0.293,
                            0.237,
                            9,
                        )
                        if not low:
                            for kk in range(4):
                                rod(
                                    "Jade",
                                    q,
                                    q
                                    + V(
                                        (u(-0.5, 0.5), u(-0.42, 0.43), u(0.064, 0.331))
                                    ),
                                    0.101,
                                    0.001,
                                    5,
                                )
                    if k % 2 == 0:
                        q = tip - V((0, 0, u(0.526, 0.991)))
                        rod(G, tip, q, 0.009)
                        ball(H, q, 0.053, 0.053, 0.096, 10)
                        hoop(G, q, 0.088, 0.009, Y, 12)
            for i in range(3):
                box(
                    L,
                    (0, -0.626, 0.362 + i * 0.109),
                    1.255 - i * 0.194,
                    0.994 - i * 0.134,
                    0.121,
                )
            for s in sides:
                rod(
                    L,
                    (s * 0.402, -0.612, 0.626),
                    (s * 0.402, -0.612, 1.485),
                    0.096,
                    0.077,
                    8,
                )
                hoop(G, (s * 0.402, -0.612, 1.337), 0.083, 0.011, Z)
            roof(0, -0.612, 1.469, 0.583, 0.913, 0.454, B)
        else:
            for j in range(12):
                a = tau * j / 12
                c = cos(a)
                s = sin(a)
                x = 1.503 * c
                y = 1.503 * s
                h = (
                    1.681
                    + 0.623 * sin((j // 2 * 2 + 0.5) * tau / 12)
                    + 0.071 * cos(j // 2 * 4)
                )
                w = u(0.186, 0.289)
                loft(
                    L if j % 3 else B,
                    [
                        (x, y, 0.306, w * 1.25, 0.253),
                        (x, y, h * 0.59, w, 0.223),
                        (x + 0.051 * c, y + 0.051 * s, h - 0.12, w * 0.912, 0.189),
                        (x + 0.042, y, h, w * 0.676, 0.151),
                    ],
                    7,
                    0.13,
                )
                ball(T, (x, y, h - 0.031), w * 0.801, 0.16, 0.084, 8)
                if j % 2 == 0:
                    box(
                        B,
                        (1.468 * cos(a + pi / 12), 1.468 * sin(a + pi / 12), h + 0.091),
                        1.201,
                        0.391,
                        0.249,
                        (0, 0, a + pi / 12 + pi / 2),
                    )
                for k in range(5 if not low else 1):
                    p = V((x, y, h - 0.08)) + V((cos(k * 2), sin(k * 2), 0)) * 0.137
                    ball(T, p, 0.083, 0.091, 0.052, 8)
                    line(
                        T,
                        [
                            p,
                            p + V((0.036, -0.04, -0.103)),
                            p + V((-0.025, -0.065, -0.26 - 0.119 * sin(k))),
                        ],
                        [0.022, 0.015, 0.002],
                        5,
                    )
                for side in sides:
                    p = V((x, y, h * 0.73)) + V((c, s, 0)) * side * 0.241
                    v = V((-s, c, 0)) * 0.099
                    line(
                        J,
                        [
                            p - v,
                            p + V((0, 0, 0.172)),
                            p + v,
                            p - V((0, 0, 0.175)),
                            p - v,
                        ],
                        0.016,
                    )
                    rod(G, p - V((0, 0, 0.265)), p + V((0, 0, 0.243)), 0.012)
            for j in range(3):
                hoop(L, (0, 0, 0.325), 0.474 + 0.213 * j, 0.034, Z)
        p = (0, -0.68 if forest else 0, 1.064 if forest else 0.9)
        joint("Offering", p, axis=2, angles=[0, 90, 180, 270, 360])
        ball(J, p, 0.116, 0.116, 0.237)
        hoop(G, p, 0.305, 0.019)
        hoop(G, p, 0.251, 0.009, X)
