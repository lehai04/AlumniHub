/**
 * VAI TRÒ: Nạp dữ liệu minh họa cộng đồng vào môi trường demo.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
import { createHash, randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { readConfig } from "../src/cau-hinh.ts";
import { createPool } from "../src/co-so-du-lieu.ts";

// Separate, recognizable fixtures; never overwrite members or edited sample content.
const password = "VLUdemo!2026";
const marker = "[DỮ LIỆU MẪU LOCAL]";
const people = [
  [
    "mai",
    "Nguyễn Hoàng Mai",
    "Công nghệ thông tin",
    "K24",
    "Product Designer",
    "Thiết kế sản phẩm, nghiên cứu người dùng",
    "Mình mong muốn kết nối với các anh chị quan tâm đến thiết kế và công nghệ.",
  ],
  [
    "minh",
    "Trần Quang Minh",
    "Công nghệ thông tin",
    "K22",
    "Kỹ sư phần mềm",
    "TypeScript, PostgreSQL, phát triển web",
    "Chia sẻ kinh nghiệm xây dựng sản phẩm và đồng hành cùng các bạn mới đi làm.",
  ],
  [
    "linh",
    "Lê Thùy Linh",
    "Quan hệ Công chúng - Truyền thông",
    "K25",
    "Chuyên viên truyền thông",
    "Nội dung, truyền thông, kể chuyện thương hiệu",
    "Mình thích kết nối những câu chuyện có ích trong cộng đồng Alumni.",
  ],
  [
    "huy",
    "Phạm Gia Huy",
    "Quản trị kinh doanh",
    "K21",
    "Quản lý dự án",
    "Quản lý dự án, vận hành, khởi nghiệp",
    "Tìm bạn cùng trao đổi về quản trị và những bước đầu xây dựng đội ngũ.",
  ],
  [
    "an",
    "Võ Ngọc An",
    "Mỹ thuật và Thiết kế",
    "K26",
    "Nhà thiết kế đồ họa",
    "Thiết kế đồ họa, nhận diện, portfolio",
    "Mình đang hoàn thiện portfolio và muốn học hỏi kinh nghiệm từ các anh chị.",
  ],
  [
    "khoa",
    "Đặng Anh Khoa",
    "Kỹ thuật",
    "K23",
    "Kỹ sư dự án",
    "Kỹ thuật, lập kế hoạch, phối hợp nhóm",
    "Cùng chia sẻ các bài học thực tế từ công việc và dự án.",
  ],
  [
    "trang",
    "Bùi Thu Trang",
    "Du lịch",
    "K24",
    "Chuyên viên điều hành",
    "Dịch vụ, tổ chức hoạt động, chăm sóc khách hàng",
    "Mong được gặp lại bạn học và tham gia các hoạt động cộng đồng.",
  ],
  [
    "nam",
    "Nguyễn Thành Nam",
    "Tài chính - Ngân hàng",
    "K27",
    "Chuyên viên phân tích",
    "Phân tích dữ liệu, Excel, tài chính",
    "Quan tâm đến học tập lâu dài và những lời khuyên nghề nghiệp thiết thực.",
  ],
] as const;

const posts = [
  [
    0,
    "intro",
    "Một lời chào từ cựu sinh viên K24\n\nMình là Mai, hiện làm thiết kế sản phẩm. Điều quý nhất sau khi ra trường là vẫn có những người bạn sẵn sàng góp ý, chia sẻ cơ hội và học cùng nhau.\n\nMọi người đang làm trong lĩnh vực nào? Cùng giới thiệu để kết nối nhé!",
  ],
  [
    1,
    "career",
    "Ba điều mình ước được biết khi bắt đầu công việc đầu tiên\n\n1. Hỏi rõ mục tiêu trước khi bắt tay làm.\n2. Ghi lại những điều đã học mỗi tuần.\n3. Chủ động xin phản hồi, kể cả khi công việc đang thuận lợi.\n\nCác bạn có lời khuyên nào muốn gửi đến thế hệ vừa tốt nghiệp?",
  ],
  [
    2,
    "intro",
    "Câu chuyện nhỏ, kết nối lớn\n\nMột cuộc trò chuyện với bạn cũ đã giúp mình nhìn lại hướng đi nghề nghiệp. Mình muốn cùng mọi người chia sẻ những trải nghiệm như vậy: một người hướng dẫn, một dự án đầu tiên hoặc một lần đổi hướng đáng nhớ.\n\nBạn đã nhận được lời khuyên nào khiến mình nhớ mãi?",
  ],
  [
    3,
    "career",
    "Từ thành viên đến người điều phối nhóm\n\nThử thách lớn nhất của mình không phải phân chia công việc mà là thống nhất điều gì thực sự quan trọng. Một cuộc trao đổi ngắn đầu tuần giúp cả nhóm nhìn thấy các vướng mắc sớm hơn.\n\nMình muốn học thêm cách mọi người tổ chức công việc và chia sẻ trách nhiệm.",
  ],
  [
    4,
    "career",
    "Portfolio nên kể câu chuyện gì?\n\nMình đang sắp xếp lại portfolio: bối cảnh, bài toán, lựa chọn thiết kế và bài học sau dự án. Mình thấy việc giải thích quá trình thường hữu ích hơn chỉ đưa ra kết quả cuối cùng.\n\nAnh chị có kinh nghiệm góp ý portfolio có thể chia sẻ tiêu chí mình thường chú ý không?",
  ],
  [
    5,
    "intro",
    "Kết nối qua những dự án đã cùng làm\n\nNhìn lại đồ án tốt nghiệp, điều mình nhớ nhất là cách cả nhóm vượt qua những lần làm lại. Mình muốn gặp thêm các bạn có cùng sở thích giải quyết vấn đề thực tế và học kỹ năng mới.\n\nBạn còn giữ liên lạc với nhóm đồ án của mình chứ?",
  ],
  [
    6,
    "intro",
    "Một buổi cà phê, nhiều góc nhìn\n\nMình muốn gợi ý một buổi trao đổi nhỏ giữa các cựu sinh viên quan tâm đến dịch vụ và trải nghiệm khách hàng. Đây là ý tưởng minh họa để mọi người thử bình luận, chưa phải hoạt động đã tổ chức.\n\nBạn muốn thảo luận về chủ đề nào?",
  ],
  [
    7,
    "career",
    "Học Excel từ những câu hỏi thực tế\n\nMình bắt đầu bằng một bảng theo dõi công việc cá nhân, sau đó học thêm cách làm sạch dữ liệu, lập bảng tổng hợp và kiểm tra công thức. Mỗi kỹ năng mới đều đến từ một câu hỏi cụ thể.\n\nMọi người thường học công cụ mới bằng cách nào?",
  ],
  [
    0,
    "career",
    "Chuẩn bị cho một buổi trao đổi nghề nghiệp\n\nMình thường chuẩn bị ba câu hỏi: công việc thực tế diễn ra thế nào, kỹ năng nào cần cải thiện và bước nhỏ nào có thể làm ngay trong tháng tới.\n\nAnh chị sẵn sàng chia sẻ kinh nghiệm có thể để lại lĩnh vực chuyên môn dưới phần bình luận nhé.",
  ],
  [
    1,
    "intro",
    "Cùng học, cùng chia sẻ\n\nMình dành một khoảng thời gian mỗi tuần để đọc và thử một kỹ thuật mới. Viết lại điều đã hiểu giúp mình nhận ra phần còn thiếu và dễ trao đổi với đồng nghiệp hơn.\n\nNếu có một chủ đề muốn học cùng cộng đồng, bạn sẽ chọn gì?",
  ],
  [
    2,
    "career",
    "Kinh nghiệm trình bày một dự án trong buổi phỏng vấn\n\nMình chọn một dự án để nói rõ vai trò cá nhân, quyết định đã đưa ra và kết quả có thể kiểm chứng. Nếu có việc chưa đạt kỳ vọng, mình chia sẻ cả cách đã điều chỉnh.\n\nBạn thấy phần nào khó nhất khi kể về kinh nghiệm của mình?",
  ],
  [
    3,
    "intro",
    "Một lời cảm ơn dành cho người đã giúp mình bắt đầu\n\nCó những hỗ trợ rất nhỏ nhưng đúng thời điểm: góp ý một bản CV, giới thiệu một tài liệu hoặc lắng nghe lúc mình phân vân. Mình mong cộng đồng là nơi những sự hỗ trợ đó tiếp tục được nối dài.",
  ],
] as const;

function id(key: string) {
  const value = createHash("sha256")
    .update(`vlu-community-demo-v1:${key}`)
    .digest("hex");
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-4${value.slice(13, 16)}-a${value.slice(17, 20)}-${value.slice(20, 32)}`;
}

async function seed() {
  const config = readConfig(process.env);
  const database = new URL(config.databaseUrl);
  if (
    config.appEnv !== "dev" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(database.hostname)
  )
    throw new Error(
      "Community demo requires APP_ENV=dev and a loopback PostgreSQL database",
    );
  const pool = createPool(config.databaseUrl);
  const db = await pool.connect();
  const added = { accounts: 0, posts: 0, comments: 0, connections: 0 };
  const timestamp = (hours: number) => new Date(Date.now() - hours * 3600000);
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(68715019)");
    if (
      !(
        await db.query(
          "SELECT 1 FROM public.schema_migrations WHERE name='018_community_network.sql'",
        )
      ).rowCount
    )
      throw new Error("Apply migration 018 before seeding community content");
    const accounts: string[] = [];
    for (const [index, person] of people.entries()) {
      const [key, name, faculty, cohort, occupation, skills, intro] = person;
      const account = id(`person:${key}`);
      const salt = randomBytes(16).toString("hex");
      const hash = (await promisify(scrypt)(password, salt, 64)) as Buffer;
      const email = `${key}.community@example.test`;
      const result = await db.query(
        `INSERT INTO public.alumni_accounts(id,email,password_hash,full_name,identifier_type,identifier,faculty,phone,occupation,workplace,cohort)
        VALUES($1,$2,$3,$4,'mssv',$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING RETURNING id`,
        [
          account,
          email,
          `${salt}:${hash.toString("hex")}`,
          `[Mẫu] ${name}`,
          `DEMOCOM2026${String(index + 1).padStart(2, "0")}`,
          faculty,
          `00000000${String(index + 1).padStart(2, "0")}`,
          occupation,
          "Đơn vị minh họa local",
          cohort,
        ],
      );
      if (
        !(
          await db.query(
            "SELECT 1 FROM public.alumni_accounts WHERE id=$1 AND email=$2",
            [account, email],
          )
        ).rowCount
      )
        throw new Error(
          "Demo identity collision; no existing account was modified",
        );
      if (result.rowCount) {
        added.accounts++;
        await db.query(
          `INSERT INTO public.alumni_cards(account_id,code,reviewed_by)
          VALUES($1,'ALN '||to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh','DDMMYY')||' '||lpad(nextval('public.alumni_card_number')::text,6,'0'),'local:community-demo')`,
          [account],
        );
      }
      await db.query(
        "INSERT INTO public.career_profiles(account_id,profile,looking) VALUES($1,$2,false) ON CONFLICT DO NOTHING",
        [
          account,
          {
            fullName: `[Mẫu] ${name}`,
            email,
            phone: `00000000${String(index + 1).padStart(2, "0")}`,
            specialty: faculty,
            cohort,
            jobTitle: occupation,
            skills,
            intro: `${marker}\n${intro}`,
            experience: `${occupation} — kinh nghiệm giả lập để xem giao diện hồ sơ.`,
            education: "Trường Đại học Văn Lang (hồ sơ mẫu)",
            location: "TP. Hồ Chí Minh",
          },
        ],
      );
      accounts.push(account);
    }
    const postIds: string[] = [];
    const newPosts = new Set<string>();
    const addPost = async (
      key: string,
      author: number,
      topic: string,
      body: string,
      status: string,
      hours: number,
      note = "",
    ) => {
      const postId = id(`post:${key}`);
      const visible = status === "visible";
      const date = timestamp(hours);
      const result = await db.query(
        `INSERT INTO public.alumni_community_posts(id,author_id,topic,body,status,created_at,published_at,published_revision,moderated_by,moderated_at,decision_note)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING RETURNING id`,
        [
          postId,
          accounts[author],
          topic,
          `${marker}\n\n${body}`,
          status,
          date,
          visible ? date : null,
          visible ? 1 : null,
          status === "pending" ? null : "local:community-demo",
          status === "pending" ? null : date,
          note,
        ],
      );
      if (result.rowCount) {
        added.posts++;
        newPosts.add(postId);
        await db.query(
          `INSERT INTO public.community_post_versions(post_id,revision,body,topic,status,note,created_at,reviewed_by,reviewed_at)
          VALUES($1,1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            postId,
            `${marker}\n\n${body}`,
            topic,
            visible
              ? "approved"
              : status === "rejected"
                ? "rejected"
                : "pending",
            note,
            date,
            status === "pending" ? null : "local:community-demo",
            status === "pending" ? null : date,
          ],
        );
      }
      return postId;
    };
    for (const [index, [author, topic, body]] of posts.entries())
      postIds.push(
        await addPost(
          String(index),
          author,
          topic,
          body,
          "visible",
          index * 3 + 1,
        ),
      );
    await addPost(
      "pending",
      0,
      "intro",
      "Ý tưởng cho buổi trao đổi giữa các khóa\n\nBài mẫu đang chờ Admin duyệt. Dùng bài này để thử quy trình xét duyệt và xem thay đổi trên bảng tin.",
      "pending",
      0.5,
    );
    await addPost(
      "rejected",
      0,
      "career",
      "Bản nháp chia sẻ cơ hội nghề nghiệp cần bổ sung thông tin.",
      "rejected",
      4,
      "[Mẫu] Vui lòng bổ sung mô tả rõ ràng và thông tin liên hệ trước khi gửi duyệt lại.",
    );

    const messages = [
      [
        0,
        1,
        "Chào Mai! Mình cũng rất muốn trao đổi thêm về cách phối hợp giữa thiết kế và phát triển sản phẩm.",
      ],
      [
        0,
        2,
        "Chào mọi người, mình làm truyền thông. Rất vui khi có thêm một nơi để gặp lại các bạn Văn Lang.",
      ],
      [
        1,
        7,
        "Phần ghi lại bài học mỗi tuần rất hữu ích. Mình sẽ thử áp dụng từ tuần này.",
      ],
      [1, 0, "Mình bổ sung một điều: đừng ngại nói rõ khi chưa hiểu yêu cầu."],
      [
        2,
        6,
        "Người hướng dẫn đầu tiên đã giúp mình tự tin hơn khi trao đổi với khách hàng.",
      ],
      [
        3,
        5,
        "Nhóm mình cũng dành đầu tuần để làm rõ các đầu việc đang bị vướng.",
      ],
      [
        4,
        0,
        "Mình thường chú ý cách bạn giải thích bài toán và lý do chọn hướng giải quyết.",
      ],
      [
        4,
        2,
        "Một trang giới thiệu ngắn, dễ đọc sẽ giúp người xem hiểu vai trò của bạn nhanh hơn.",
      ],
      [5, 3, "Nhóm đồ án của mình vẫn có một buổi gặp lại hằng năm."],
      [
        6,
        2,
        "Mình muốn trao đổi về cách lắng nghe và xử lý phản hồi của khách hàng.",
      ],
      [7, 1, "Bắt đầu từ một bảng dữ liệu nhỏ là cách học rất thực tế."],
      [
        8,
        5,
        "Mình sẵn sàng chia sẻ kinh nghiệm phối hợp nhóm trong dự án kỹ thuật.",
      ],
      [8, 6, "Mình quan tâm đến lộ trình phát triển trong lĩnh vực dịch vụ."],
      [9, 7, "Mình muốn cùng học cách trình bày dữ liệu rõ ràng hơn."],
      [
        10,
        0,
        "Khó nhất với mình là chọn đủ ít chi tiết để người nghe theo kịp.",
      ],
      [
        11,
        4,
        "Cảm ơn những anh chị đã dành thời gian góp ý portfolio cho các bạn mới đi làm.",
      ],
    ] as const;
    for (const [index, [post, author, body]] of messages.entries()) {
      const commentId = id(`comment:${index}`);
      added.comments +=
        (
          await db.query(
            "INSERT INTO public.community_comments(id,post_id,author_id,body,created_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
            [
              commentId,
              postIds[post],
              accounts[author],
              `[Mẫu] ${body}`,
              timestamp(post * 3 + 0.7),
            ],
          )
        ).rowCount ?? 0;
      if (index < 8)
        added.comments +=
          (
            await db.query(
              "INSERT INTO public.community_comments(id,post_id,author_id,parent_id,body,created_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",
              [
                id(`reply:${index}`),
                postIds[post],
                accounts[posts[post][0]],
                commentId,
                "[Mẫu] Cảm ơn bạn đã chia sẻ! Mình rất mong được trao đổi thêm cùng mọi người.",
                timestamp(post * 3 + 0.4),
              ],
            )
          ).rowCount ?? 0;
    }
    for (const [index, postId] of postIds.entries()) {
      if (!newPosts.has(postId)) continue;
      for (let person = 0; person < people.length; person++)
        if ((person + index) % 3 !== 0)
          await db.query(
            "INSERT INTO public.community_likes(account_id,post_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
            [accounts[person], postId],
          );
    }
    for (const post of [1, 4, 8])
      if (added.accounts)
        await db.query(
          "INSERT INTO public.community_reposts(account_id,post_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
          [accounts[0], postIds[post]],
        );

    const pairs = [
      [0, 1, "accepted"],
      [0, 2, "accepted"],
      [0, 3, "pending"],
      [4, 0, "pending"],
      [6, 0, "pending"],
      [1, 5, "accepted"],
      [2, 6, "accepted"],
      [3, 7, "accepted"],
    ] as const;
    for (const [index, [from, to, status]] of pairs.entries()) {
      const connectionId = id(`connection:${index}`);
      const inserted = await db.query(
        "INSERT INTO public.community_connections(id,requester_id,recipient_id,status,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$5) ON CONFLICT DO NOTHING RETURNING id",
        [
          connectionId,
          accounts[from],
          accounts[to],
          status,
          timestamp(index + 2),
        ],
      );
      added.connections += inserted.rowCount ?? 0;
      // Do not restore follows or invitations that a tester has already changed.
      if (inserted.rowCount && status === "accepted")
        await db.query(
          "INSERT INTO public.community_follows(account_id,target_id) VALUES($1,$2),($2,$1) ON CONFLICT DO NOTHING",
          [accounts[from], accounts[to]],
        );
      if (inserted.rowCount && status === "pending")
        await db.query(
          "INSERT INTO public.career_notifications(account_id,event_key,title,body,href) VALUES($1,$2,$3,$4,'/community?tab=connections') ON CONFLICT DO NOTHING",
          [
            accounts[to],
            `demo-community:invitation:${connectionId}`,
            "[Mẫu] Bạn có lời mời kết nối",
            `[Mẫu] ${people[from][1]} muốn kết nối với bạn.`,
          ],
        );
    }
    // This independent follow shows how Following differs from Connections.
    if (added.accounts)
      await db.query(
        "INSERT INTO public.community_follows(account_id,target_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [accounts[0], accounts[7]],
      );
    await db.query("COMMIT");
    console.log(
      JSON.stringify({
        added,
        primaryLogin: "mai.community@example.test",
        password,
        community: "http://localhost:8080/community",
      }),
    );
  } catch (error) {
    await db.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    db.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Community seed failed",
  );
  process.exitCode = 1;
});
