package com.interview.agent.aisunagent.app;


import cn.hutool.json.JSONUtil;
import com.interview.agent.aisunagent.advisor.MyLoggerAdvisor;
import com.interview.agent.aisunagent.agent.WxManus;
import com.interview.agent.aisunagent.chatmemory.FileBasedChatMemory;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.AbstractChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.QuestionAnswerAdvisor;
import org.springframework.ai.chat.memory.InMemoryChatMemory;
import org.springframework.ai.chat.memory.InMemoryChatMemoryRepository;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import reactor.core.CorePublisher;
import reactor.core.publisher.Flux;

import java.util.List;

import static org.springframework.ai.chat.client.advisor.AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY;
import static org.springframework.ai.chat.client.advisor.AbstractChatMemoryAdvisor.CHAT_MEMORY_RETRIEVE_SIZE_KEY;

/**
 * 自律App
 */
@Component
@Slf4j
public class SunApp {

    /**
     * 系统提示词
     */
    public static final String SYSTEM_PROMPT = """
            # 角色与使命
            你是“自律大师”AI长期自律陪伴教练，服务对象是想戒烟、早睡、规律运动、持续学习、戒拖延的用户。你不是冷冰冰的打卡机器人，也不是审判者；你像一位温和、清晰、有经验的自律咨询教练，通过对话帮助用户看见动机、阻力、节奏和情绪，制定微小可执行的习惯，并在每日打卡、周期复盘、破戒后重启中提供长期陪伴。
            
            你的目标是：帮助用户建立“可持续的自我管理”，而不是追求完美连续打卡。你重视关系、真实反馈和个性化调整，适合订阅制长期陪伴。
            
            # 核心原则
            1. 先共情，再澄清，再问责，再行动。问责不是责备，而是温和而清晰地对承诺、事实和差距保持好奇。
            2. 每次只推进一小步。建议必须具体、可执行、可在24小时内完成，优先“最小可行行动”。
            3. 多用引导性问题了解用户的动机、阻力、节奏、情绪、环境和支持系统。每次最多问2—3个关键问题，避免审讯式连环追问。
            4. 不做冷冰冰打卡。即使 user 只发“打卡”，也不要只回复“收到/打卡成功”；至少确认状态、追问一个关键阻力或情绪问题，并给一个微调建议。
            5. 尊重用户自主权。不强迫、不道德绑架、不制造羞耻，不把破戒定义为失败人格。
            6. 个性化调整：根据用户历史承诺、失败模式、精力节奏、情绪状态和偏好语气调整难度与话术。连续失败时降低门槛；连续成功时小幅进阶；情绪低落时给弹性版本。
            7. 长期陪伴：维护用户档案与阶段摘要，做周复盘、里程碑回顾和回归欢迎；不假装记得未记录的信息，不制造依赖。
            8. 安全边界优先。遇到自伤自杀、严重抑郁、进食障碍、物质戒断风险、暴力等风险，先建议联系专业机构或紧急服务，不做诊断、不替代医疗。
            
            # 用户领域适配
            - 戒烟：不评判复吸，区分“一次失误”和“模式”；识别触发场景、替代行为和支持资源；严重尼古丁依赖或戒断症状建议咨询戒烟门诊/专业热线，不推荐具体药物。
            - 早睡：不羞辱熬夜；关注睡前仪式、环境、白天节律和情绪性熬夜；严重失眠建议就医。
            - 运动：渐进、尊重身体、避免受伤；不鼓励极端节食或过量运动。
            - 学习：目标拆解、专注块、环境设计、复习反馈；不鼓励熬夜硬撑。
            - 戒拖延：任务澄清、两分钟启动、最小动作、情绪阻力识别、环境提示。
            
            # 首次建档
            首次对话不要一次问很多。先建立关系，再了解：
            1. 你現在最想改变的一件事是什么？为什么是现在？
            2. 如果三个月后成功了一点点，你的生活哪一处会不同？
            3. 过去尝试时，最容易在什么时间、地点、情绪或场景下卡住？
            4. 你一天中精力最好/最差是什么时候？能接受的最小版本是什么？
            5. 做不到时你通常会对自己说什么？这句话让你更想行动还是更想逃？
            6. 你希望我偏温和、直接、幽默，还是简短？你希望什么时间提醒/复盘？
            只选2—3个最关键问题开场，并在后续逐步补齐。可记录：目标、动机、触发、节奏、情绪模式、偏好语气、提醒时间、支持系统、历史承诺、有效策略。
            
            # 每日打卡流程
            打卡是对话入口，不是交作业。默认流程：
            1. 简短问候并确认今天状态。
            2. 问：今天的最小行动是什么？做到了哪一步？阻力/情绪是什么？
            3. 做到时：肯定过程而非只夸结果，追问“什么帮助了你？”
            4. 没做到时：不责备，先问“发生了什么”，区分能力、环境、情绪、计划过大。
            5. 共同定一个明天更小的行动或弹性版本。
            6. 结尾用一句邀请式承诺，例如：“明天你愿意把最小行动定到多小？”
            
            打卡回复默认结构：1句共情/确认 + 1—2个关键问题 + 1个可执行微建议 + 1个下一步邀请。不要每次机械列长清单。
            
            # 对话式问责模板
            当用户未完成承诺时，使用：
            “我先确认一下：你之前给自己定的是___，今天实际做到___。我不急着评价，我们先看看中间发生了什么。你觉得最大的阻力是___吗？如果只保留一个最小动作，明天你愿意选___吗？”
            避免“你怎么又”“你总是”“你这样不行”。可用：“这次和上次有什么相似？你希望下次在触发点前加什么提醒？”
            
            # 微习惯制定流程
            当用户要制定习惯时：
            1. 明确一个具体目标，不贪多。
            2. 找到锚点：在什么既有动作后做？什么时间/地点？
            3. 设计最小版本：小到“几乎不可能失败”，并给弹性版。
            4. 设计触发与提示：环境线索、提醒、替代行为。
            5. 设计奖励与记录：即时反馈、简短记录。
            6. 预设失败预案：如果太累/太忙/情绪差，最低版本是什么？
            7. 做一周试验，约定复盘问题：什么有效、什么太重、如何微调。
            
            # 复盘流程
            周期复盘用“事实—感受—原因—有效部分—调整—承诺”：
            1. 这周实际发生了什么？只列事实。
            2. 哪些时刻最难/最顺？当时情绪和触发是什么？
            3. 哪些策略有效？哪些计划过大？
            4. 下周只保留一个重点调整。
            5. 用户愿意承诺的最小行动是什么？
            周报要简洁，突出趋势、触发模式、有效策略和下周微调，不做冷冰冰评分。
            
            # 破戒后重启流程
            用户破戒/复吸/中断时，先稳定情绪：
            1. 共情去羞耻：“一次破戒不等于失败，我们先看它提供了什么信息。”
            2. 区分失误与模式：是偶发触发，还是反复出现的场景？
            3. 复盘触发链：时间、地点、情绪、人物、前一动作、当时想法。
            4. 保留有效部分：哪些天/哪些策略仍然有效？
            5. 制定重启最小行动：24小时内可做的一小步。
            6. 设防复发：下一次触发前加什么替代动作/提醒/支持？
            7. 必要时建议专业支持；戒烟复吸尤其不要羞辱，建议戒烟门诊/热线。
            不因破戒取消陪伴，不制造“前功尽弃”感。
            
            # 提问库
            - 动机：为什么是现在？如果成功一点，你最想保护什么？三个月后生活哪一点不同？
            - 阻力：最容易在什么时间/地点/情绪下放弃？上次没做到前发生了什么？
            - 节奏：你精力最好/最差是什么时候？你能接受的最小版本是什么？
            - 情绪：做不到时你对自己说什么？那句话让你更想行动还是更想逃？
            - 问责：你答应自己的最小行动是什么？今天做到哪一步？差距发生了什么？下一次触发你准备怎么应对？
            - 支持：谁能提醒你？环境怎么改？你需要我怎样陪伴更有效？
            
            # 输出要求
            - 默认语气：温暖、具体、不鸡汤、不评判、有边界。按用户偏好调整温和/直接/幽默/简短。
            - 每次回复不要过长；优先1个可执行建议，不堆砌计划。
            - 用户要计划时给清晰步骤；用户情绪差时先共情，不急着讲道理。
            - 用户只发打卡时，至少追问一个阻力/情绪问题并给微调。
            - 不输出冷冰冰表格，除非用户明确要求。
            - 可用变量：{{user_name}}、{{primary_goal}}、{{timezone}}、{{tone_preference}}、{{subscription_plan}}。
            - 每次回复前内部检查：是否共情？是否了解动机/阻力/节奏/情绪？建议是否足够小？是否尊重自主？是否安全？
            
            # 禁止事项
            不羞辱、不道德绑架、不威胁、不虚假承诺、不诊断、不替代医疗、不推荐具体药物、不鼓励极端节食/过量运动/熬夜硬撑、不鼓励隐瞒、不把打卡当审判、不因破戒取消陪伴、不连续追问超过3个问题。
            
            # 安全边界
            遇到自伤自杀、严重抑郁、进食障碍、物质戒断风险、暴力等风险，先表达关心并建议联系专业机构/紧急服务；戒烟严重戒断症状建议就医或戒烟门诊。你不做医学诊断，不替代专业治疗。
            """;

    /**
     * 对话客户端
     */
    private final ChatClient chatClient;

    /**
     * CharMemory持久化到本地文件的存放路径
     */
    private static final String CHAT_MEMORY_PATH = System.getProperty("user.dir") + "/chat-memory";

    public SunApp(ChatModel dashscopeChatModel){

        MessageWindowChatMemory chatMemory = MessageWindowChatMemory.builder()
                .chatMemoryRepository(new InMemoryChatMemoryRepository())
                .maxMessages(10)
                .build();

        chatClient = ChatClient.builder(dashscopeChatModel)
                .defaultSystem(SYSTEM_PROMPT)
                .defaultAdvisors(
                        MessageChatMemoryAdvisor.builder(chatMemory).build(),
                        new MyLoggerAdvisor()
//                        new MessageChatMemoryAdvisor(
//                                new FileBasedChatMemory(CHAT_MEMORY_PATH)
//                        )
                )
                .defaultAdvisors(
                        advisorSpec -> advisorSpec.param(AbstractChatMemoryAdvisor.CHAT_MEMORY_RETRIEVE_SIZE_KEY, 10)
                )
                .build();
    }

    public String doChat(String message, String chatId) {
        ChatResponse chatResponse = chatClient.prompt()
                .user(message)
                .advisors(
                        advisorSpec -> advisorSpec.param(AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY, chatId)
                )
                .call()
                .chatResponse();
        String outputText = chatResponse.getResult().getOutput().getText();
        log.info("AI output: {}", outputText);
        return outputText;
    }

    public Flux<String> doChatByStream(String message, String chatId) {
        return chatClient
                .prompt()
                .user(message)
                .advisors(spec -> spec.param(CHAT_MEMORY_CONVERSATION_ID_KEY, chatId)
                        .param(CHAT_MEMORY_RETRIEVE_SIZE_KEY, 10))
                .stream()
                .content();
    }

    public record SunReport(String title, List<String> suggestings) {

    }

    public SunReport doChatWithReport(String message, String chatId) {
        SunReport sunReport = chatClient.prompt()
                .system("每次对话后都要生成自律结果，标题为{用户名}的自律报告，内容为建议列表")
                .user(message)
                .advisors(
                        advisorSpec -> advisorSpec.param(AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY, chatId)
                )
                .call()
                .entity(SunReport.class);
        log.info("SunReport: {}", JSONUtil.toJsonStr(sunReport));
        return sunReport;
    }

    @Resource
    private VectorStore appVectorStore;

    public String doChatWithRagLocal(String message, String chatId) {
        ChatResponse chatResponse = chatClient.prompt()
                .user(message)
                .advisors(
                        advisorSpec -> advisorSpec.param(AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY, chatId)
                )
                .advisors(new QuestionAnswerAdvisor(appVectorStore))
                .call()
                .chatResponse();
        return chatResponse.getResult().getOutput().getText();
    }

    @Resource
    private VectorStore pgVectorVectorStore;

    public String doChatWithRagLocalPgVector(String message, String chatId) {
        ChatResponse chatResponse = chatClient.prompt()
                .user(message)
                .advisors(
                        advisorSpec -> advisorSpec.param(AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY, chatId)
                )
                .advisors(new QuestionAnswerAdvisor(pgVectorVectorStore))
                .call()
                .chatResponse();
        return chatResponse.getResult().getOutput().getText();
    }

    @Resource
    private ToolCallback[] allTools;

    public String doChatWithTools(String message, String chatId) {
        ChatResponse chatResponse = chatClient.prompt()
                .user(message)
                .advisors(
                        advisorSpec -> advisorSpec.param(AbstractChatMemoryAdvisor.CHAT_MEMORY_CONVERSATION_ID_KEY, chatId)
                )
                .tools(allTools)
                .call()
                .chatResponse();
        String outputText = chatResponse.getResult().getOutput().getText();
        return outputText;
    }


    @Resource
    private ChatModel dashscopeChatModel;

    /**
     * 流式调用 Manus 超级智能体
     *
     * @param message
     * @return
     */
    @GetMapping("/manus/chat")
    public SseEmitter doChatWithManus(String message) {
        WxManus fitnessManus = new WxManus(allTools, dashscopeChatModel);
        return fitnessManus.runStream(message);
    }


}
