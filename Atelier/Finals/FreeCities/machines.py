def wheel(x, y, z, r):
    p = (x, y, z)
    hoop(W, p, r - 0.04, 0.055, X)
    hoop(D, p, r, 0.021, X)
    rod(D, (x - 0.1, y, z), (x + 0.1, y, z), 0.092)
    rod(G, (x - 0.11, y, z), (x + 0.11, y, z), 0.056, n=8)
    for i in range(10):
        a = i * tau / 10
        rod(
            W,
            p,
            (x, y + (r - 0.038) * cos(a), z + (r - 0.038) * sin(a)),
            0.03,
            0.023,
            7,
        )
        metal((x + 0.049, y + (r - 0.04) * cos(a), z + (r - 0.04) * sin(a)), X, 0.013)


def machine():
    if idx in (30, 31, 36, 45, 46):
        for s in sides:
            box(W, (s * 0.44, 0, 0.4), 0.16, 2.04, 0.19)
            box(W, (0, 0.73 * s, 0.4), 1.13, 0.15, 0.145)
            rod(D, (-0.77, 0.66 * s, 0.34), (0.77, 0.66 * s, 0.34), 0.044)
            for k in sides:
                box(D, (s * 0.44, k * 0.89, 0.4), 0.171, 0.14, 0.202)
                metal((s * 0.44, k * 0.89, 0.49), Z)
                wheel(s * 0.658, k * 0.66, 0.34, 0.319)
        for i in range(7):
            box(W, (0, 0.2 * (i - 3), 0.466), 0.83, 0.19, 0.056)
        joint("Ratchet", (0.554, 0, 0.52), axis=0, angles=[0, -55, -100, -15, 0])
        gear((0.554, 0, 0.52))
        rod(D, (-0.55, 0, 0.52), (0.65, 0, 0.52), 0.046)
        box(G, (0.663, 0.117, 0.52), 0.035, 0.28, 0.044)
        rod(W, (0.68, 0.236, 0.52), (0.84, 0.236, 0.52), 0.032)
        use("Root")
    if idx in (30, 36, 45):
        h = {30: 1.03, 36: 1.67, 45: 1.95}[idx]
        length = {30: 1.18, 36: 1.52, 45: 1.82}[idx]
        for s in sides:
            for k in sides:
                rod(W, (s * 0.41, k * 0.808, 0.48), (s * 0.41, 0, h), 0.096, 0.077, 8)
                rod(G, (s * 0.49, k * 0.81, 0.48), (s * 0.49, 0, h), 0.012)
            box(D, (s * 0.41, 0, h), 0.171, 0.25, 0.25)
            rod(G, (s * 0.47, 0, h), (s * 0.57, 0, h), 0.092, n=8)
            hoop(G, (s * 0.505, 0, h), 0.108, 0.013, X)
        rod(D, (-0.55, 0, h), (0.55, 0, h), 0.065)
        if idx == 45:
            joint("Windlass", (0, 0.87, 0.71), axis=0, angles=[0, 95, 190, 165, 75, 0])
            rod(W, (-0.42, 0.87, 0.71), (0.42, 0.87, 0.71), 0.117)
            for i in range(14):
                hoop(I, (-0.27 + i * 0.04, 0.87, 0.71), 0.12, 0.019, X, 18)
            use("Root")
            for s in sides:
                box(D, (s * 0.41, 0.87, 0.59), 0.11, 0.18, 0.37)
        if idx == 36:
            for s in sides:
                box(R, (s * 0.532, -0.317, 1.064), 0.037, 0.421, 0.82, (0.207, 0, 0))
                line(
                    G,
                    [
                        (s * 0.553, -0.601, 1.411),
                        (s * 0.553, -0.412, 0.635),
                        (s * 0.553, -0.183, 0.63),
                    ],
                    0.017,
                )
                rod(D, (s * 0.523, -0.709, 1.449), (s * 0.523, 0.114, 1.449), 0.023)
                rod(G, (s * 0.53, 0, h), (s * 0.53, 0, h + 0.359), 0.052, 0.003, 6)
                for k in range(4):
                    box(
                        G,
                        (s * 0.56, -0.313, 1.13),
                        0.029,
                        0.047,
                        0.314,
                        (pi * k / 4, 0, 0),
                    )
        if idx == 45:
            for s in sides:
                use("Windlass")
                p = (s * 0.611, 0.87, 0.71)
                hoop("Copper", p, 0.357, 0.035, X)
                rod(D, (s * 0.35, 0.87, 0.71), (s * 0.7, 0.87, 0.71), 0.055)
                for k in range(8):
                    a = tau * k / 8
                    rod(
                        G,
                        (s * 0.611, 0.87 + 0.042 * sin(a), 0.71 + 0.042 * cos(a)),
                        (s * 0.611, 0.87 + 0.356 * sin(a), 0.71 + 0.356 * cos(a)),
                        0.018,
                    )
                use("Root")
                for k in sides:
                    rod(D, (s * 0.482, k * 0.89, 0.514), (s * 0.486, 0, 1.001), 0.036)
            rod(W, (-0.42, 0, 1.589), (0.42, 0, 1.589), 0.047)
        joint("Throw", (0, 0, h), axis=0, angles=[0, -13, -18, 43, 46, 20, 0])
        end = (0, length * 0.83, h + length * 0.56)
        rear = (0, -0.64, h - 0.432)
        rod(W, rear, end, 0.113, 0.064, 8)
        for j in range(10):
            f = 0.09 * j
            point = V(end).lerp(V(rear), f)
            rod(
                G if j % 3 == 0 else D,
                point,
                point + V((0, 0.036, 0.024)),
                0.076 + 0.049 * f,
                n=10,
            )
        if idx == 30:
            ball(D, end, 0.255, 0.26, 0.135)
            hoop(G, end, 0.25, 0.02, Z)
            ball(B, V(end) + V((0, 0, 0.13)), 0.19)
            for i in range(9):
                hoop(I, (-0.25 + i * 0.06, 0, h), 0.15, 0.028, X, 16)
        else:
            joint("Counterweight", rear, "Throw", 0, [0, 13, 18, -43, -46, -20, 0])
            box(W, (0, -0.64, h - 0.72), 0.5, 0.42, 0.54)
            for s in sides:
                box(D, (s * 0.19, -0.64, h - 0.72), 0.08, 0.44, 0.56)
                metal((s * 0.19, -0.87, h - 0.72), Y)
            joint("Cradle", end, "Throw", 0, [0, 9, 17, -73, -34, -25, 0])
            p = V(end) - V((0, 0, 1.04))
            ball(R, p, 0.19, 0.18, 0.088)
            ball(B, p + V((0, 0, 0.107)), 0.161)
            for s in sides:
                rod(I, end, p + V((s * 0.163, 0, 0)), 0.013)
    elif idx == 31:
        for s in sides:
            rod(W, (s * 0.41, 0.49, 0.48), (0, 0, 1.038), 0.055)
            rod(D, (s * 0.41, -0.53, 0.48), (0, 0, 1.038), 0.049)
        hoop(G, (0, 0, 0.505), 0.364, 0.027, Z)
        rod(D, (0, 0, 0.49), (0, 0, 1.05), 0.137)
        joint("Elevation", (0, 0, 1), axis=0, angles=[0, -14, -14, 4, 0])
        box(W, (0, 0, 1.04), 0.3, 2, 0.18)
        for s in sides:
            box(G, (s * 0.114, 0, 1.14), 0.039, 1.91, 0.038)
            pts = [(s * i * 0.137, -0.7 + 0.006 * i * i, 1.11) for i in range(11)]
            line(D, pts, [0.09 - 0.005 * i for i in range(11)])
            line(G, [(x, y, z + 0.052) for x, y, z in pts], 0.012)
        joint("Bowstring", (0, -0.1, 1.11), "Elevation")
        for s in sides:
            rod(I, (s * 1.37, -0.1, 1.11), (0, 0.74, 1.18), 0.012)
        joint("Bolt", (0, 0, 1.18), "Elevation")
        rod(W, (0, 0.74, 1.18), (0, -1.13, 1.18), 0.033)
        rod(F, (0, -1.08, 1.18), (0, -1.42, 1.18), 0.102, 0.003, 4)
        for s in sides:
            box(R, (s * 0.039, 0.53, 1.18), 0.028, 0.315, 0.13, (0, s * 0.7, 0))
    elif idx == 46:
        for s in sides:
            box(W, (s * 0.397, 0, 0.725), 0.11, 0.85, 0.53)
            rod(G, (s * 0.37, 0, 0.89), (s * 0.51, 0, 0.89), 0.102)
        joint("Trunnion", (0, 0, 0.89), axis=0, angles=[0, 17, 17, 4, 0])
        a = V((0, 0, 0.89))
        u = V((0, -0.707, 0.707))
        rod(D, a - u * 0.46, a + u * 0.84, 0.26, 0.357, n=36)
        for j in range(7):
            t = j * 0.194 - 0.36
            rod(
                G if j in (0, 3, 6) else "Copper",
                a + u * t,
                a + u * (t + 0.055),
                0.29 + 0.08 * (t + 0.36),
                n=36,
            )
        # Muzzle: concentric lip, blackened recess and raised sight.
        rod(K, a + u * 0.861, a + u * 0.863, 0.313, n=36)
        for j in range(32 if not low else 16):
            step = tau / (16 if low else 32)

            def rim(k):
                return (
                    a + u * 0.875 + V((cos(k), sin(k) * 0.707, sin(k) * 0.707)) * 0.351
                )

            rod(G, rim(j * step), rim((j + 1) * step), 0.042, n=9)
        for j in range(16):
            v = V((cos(j * pi / 8), sin(j * pi / 8) * 0.707, sin(j * pi / 8) * 0.707))
            rod(
                "Copper",
                a + u * 0.035 + v * 0.291,
                a + u * 0.655 + v * 0.344,
                0.016,
                0.011,
            )
        use("Root")
        for j in range(3):
            ball(D, (-0.25 + j * 0.25, 0.722, 0.615), 0.124)
        for s in sides:
            box("Copper", (s * 0.385, -0.352, 0.891), 0.163, 0.061, 0.19)
    elif idx == 32:
        loft(
            W,
            [
                (0, 0, z, r, r)
                for z, r in [
                    (0, 0.39),
                    (0.23, 0.46),
                    (0.57, 0.49),
                    (0.9, 0.46),
                    (1.14, 0.39),
                ]
            ],
            32,
        )
        for j in range(16):
            u = cos(j * pi / 8)
            v = sin(j * pi / 8)
            line(
                "Bark",
                [
                    (u * r, v * r, z)
                    for z, r in [
                        (0, 0.39),
                        (0.23, 0.46),
                        (0.57, 0.49),
                        (0.9, 0.46),
                        (1.14, 0.39),
                    ]
                ],
                0.009,
            )
            for z, r in [(0.11, 0.43), (0.38, 0.48), (0.76, 0.48), (1.03, 0.43)]:
                ball(G, (u * (r + 0.02), v * (r + 0.02), z), 0.018, n=8)
        for z, r in [(0.11, 0.43), (0.38, 0.48), (0.76, 0.48), (1.03, 0.43)]:
            rod(D, (0, 0, z - 0.042), (0, 0, z + 0.042), r + 0.019, n=32)
            hoop(G, (0, 0, z), r + 0.02, 0.009, Z)
        box(R, (0, -0.497, 0.57), 0.305, 0.042, 0.305, (0, 0.785, 0))
        ball(I, (0, -0.527, 0.6), 0.095, 0.03, 0.083)
        box(I, (0, -0.534, 0.526), 0.108, 0.027, 0.066)
        for s in sides:
            ball(K, (s * 0.041, -0.554, 0.602), 0.029, 0.009, 0.029)
        rod(G, (0, 0, 1.12), (0, 0, 1.244), 0.081)
        line(I, [(0, 0, 1.22), (0.05, 0, 1.38), (0.22, 0, 1.404)], 0.033)
        joint("Cinder", (0.22, 0, 1.404), axis=1, angles=[0, 24, -26, 18, -12, 0])
        loft(
            H,
            [
                (0.22, 0, 1.38, 0.043, 0.04),
                (0.25, 0, 1.47, 0.092, 0.061),
                (0.197, 0, 1.58, 0.038, 0.03),
                (0.27, 0, 1.69, 0.003, 0.003),
            ],
        )
        for j in range(12):
            a = j * 2.4
            rod(
                G,
                (0.22, 0, 1.41),
                (0.22 + 0.17 * cos(a), 0.13 * sin(a), 1.45 + 0.14 * sin(j)),
                0.01,
                0.002,
            )
    elif idx in (33, 47):
        z = 1.5
        center = V((0, 0, z))
        for j in range(3):
            u = V((sin(j * tau / 3), cos(j * tau / 3), 0))
            rod(W, u * 0.68 + V((0, 0, 0.065)), (0, 0, 0.91), 0.036, 0.087, 8)
            ball(G, u * 0.68 + V((0, 0, 0.065)), 0.069)
            rod(G, u * 0.39 + V((0, 0, 0.417)), (0, 0, 0.31), 0.018)
        rod(D, (0, 0, 0.19), (0, 0, 0.89), 0.053, 0.108)
        hoop(G, center, 0.71, 0.045)
        for j in range(0, 72, 3 if low else 1):
            u = V((sin(j * tau / 72), 0, cos(j * tau / 72)))
            rod(G, center + u * 0.655, center + u * 0.705, 0.009 if j % 6 else 0.021)
        joint("Azimuth", center, axis=2, angles=[0, 90, 180, 270, 360])
        hoop("Copper", center, 0.617, 0.028, X)
        rod(G, (0, 0, 0.79), (0, 0, 2.21), 0.019)
        if idx == 33:
            for s in sides:
                rod(G, (s * 0.052, 0, z), (s * 0.71, 0, z), 0.022)
                ball(G, (s * 0.71, 0, z), 0.055)
            u = V((0, -0.915, 0.403))
            rod(D, center - u * 0.66, center + u * 0.72, 0.085, 0.191, n=36)
            for j in range(8):
                t = -0.66 + 0.19 * j
                rod(
                    G,
                    center + u * t,
                    center + u * (t + 0.05),
                    0.102 + 0.077 * (t + 0.66),
                    n=32,
                )
            rod(J, center + u * 0.72, center + u * 0.734, 0.16, n=32)
        else:
            ball(H, center, 0.183, n=32)
            joint("Ecliptic", center, "Azimuth", 0, [0, -90, -180, -270, -360])
            hoop(G, center, 0.524, 0.033, Z)
            hoop(F, center, 0.398, 0.017, Y)
            ball(J, (0.524, 0, z), 0.075)
            ball(I, (0, 0, z + 0.398), 0.043)
            for j in range(12):
                a = j * pi / 6
                box(G, (0.52 * cos(a), 0.52 * sin(a), z), 0.081, 0.089, 0.09, (0, 0, a))
