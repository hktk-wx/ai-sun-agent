package com.interview.agent.aisunagent.rag;

import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.rag.generation.augmentation.ContextualQueryAugmenter;

/**
 * 上下文查询增强 工厂类
 */
public class AppContextualQueryAugmenterFactory {

    public static ContextualQueryAugmenter createInstance() {
        return ContextualQueryAugmenter.builder()
                .allowEmptyContext(false)
                .emptyContextPromptTemplate(
                        new PromptTemplate("""
                                你应该输出下面的内容:
                                抱歉，我只能回答自律相关的问题，别的没办法帮助您哦。
                                """)
                ).build();
    }
}
