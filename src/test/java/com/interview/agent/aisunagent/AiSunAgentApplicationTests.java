package com.interview.agent.aisunagent;

import com.interview.agent.aisunagent.agent.WxManus;
import com.interview.agent.aisunagent.app.SunApp;
import jakarta.annotation.Resource;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
class AiSunAgentApplicationTests {

    @Resource
    private ChatModel dashscopeChatModel;

    @Test
    public void testAiInvoke() {
        String reply = dashscopeChatModel.call(new Prompt("你好，AI智能体"))
                .getResult()
                .getOutput()
                .getText();
        System.out.println("AI reply: " + reply);
    }

    @Resource
    private SunApp sunApp;


    @Test
    void doChat() {
        String chatId = UUID.randomUUID().toString();
        // 第一轮对话
        System.out.println("第一轮对话");
        String aiReply = sunApp.doChat("你好，我叫小王，今天我要开始锻炼了", chatId);
        assertNotNull(aiReply);
        // 第二轮对话
        System.out.println("第二轮对话");
        aiReply = sunApp.doChat("怎么样可以变得更健康", chatId);
        assertNotNull(aiReply);
        // 第三轮对话
        System.out.println("第三轮对话");
        aiReply = sunApp.doChat("我的名字是什么，你还记得吗？", chatId);
        assertNotNull(aiReply);
    }

    @Test
    void doChatWithReport() {
        String chatId = UUID.randomUUID().toString();
        String message = "你好，我是wx，我想要健身，给我做个计划";
        SunApp.SunReport sunReport = sunApp.doChatWithReport(message, chatId);
        assertNotNull(sunReport);
    }

    @Test
    void doChatWithRagLocal() {
        String chatId = UUID.randomUUID().toString();
        String aiReply = sunApp.doChatWithRagLocal("你好，我是wx，社交聚餐、出差打乱节奏，如何保持连续性", chatId);
        assertNotNull(aiReply);
    }

    @Resource
    private VectorStore pgVectorVectorStore;

    @Test
    void pgVectorVectorStore() {
        List<Document> documents = List.of(
                new Document(
                        "Spring AI rocks!! Spring AI rocks!! Spring AI rocks!! Spring AI rocks!! Spring AI rocks!!",
                        Map.of("meta1", "meta1")
                ),
                new Document("The World is Big and Salvation Lurks Around the Corner"),
                new Document(
                        "You walk forward facing the past and you turn back toward the future.",
                        Map.of("meta2", "meta2")
                )
        );

        pgVectorVectorStore.add(documents);

        List<Document> result = pgVectorVectorStore.similaritySearch(
                SearchRequest.builder().query("Spring").topK(1).build()
        );
        assertNotNull(result);
    }

    @Test
    void doChatWithRagLocalPgVector() {
        String chatId = UUID.randomUUID().toString();
        String aiReply = sunApp.doChatWithRagLocalPgVector("你好，我是wx，社交聚餐、出差打乱节奏，如何保持连续性", chatId);
        assertNotNull(aiReply);
    }


    @Test
    void doChatWithTools() {
        // 测试联网搜索问题的答案
        testMessage("周末想带女朋友去深圳健身，推荐几个适合情侣的小众打卡地");

        // 测试网页抓取：恋爱案例分析
        testMessage("最近训练受伤了，看看编程导航网站（codefather.cn）的其他同学是怎么运动康复的？");

        // 测试资源下载：图片下载
        testMessage("直接下载一张适合做手机壁纸的健身房图片为文件");

        // 测试终端操作：执行代码
        testMessage("执行 windows 的 dir 命令来查看当前路径下的所有文件");

        // 测试文件操作：保存用户档案
        testMessage("保存我的健身档案为文件");

        // 测试 PDF 生成
        testMessage("生成一份‘七夕健身计划’PDF，包含健身中心预订、活动流程和训练清单");
    }

    private void testMessage(String message) {
        String chatId = UUID.randomUUID().toString();
        String answer = sunApp.doChatWithTools(message, chatId);
        assertNotNull(answer);
    }

    @Resource
    private WxManus wxManus;

    @Test
    void chat() {
        String userPrompt = """  
                我的好兄弟居住在内蒙呼和浩特市，请帮我找到合适的健身地点，
                并结合一些网络图片，制定一份详细的健身计划，
                并以 PDF 格式输出
                """;
        String answer = wxManus.run(userPrompt);
        assertNotNull(answer);
    }

}
