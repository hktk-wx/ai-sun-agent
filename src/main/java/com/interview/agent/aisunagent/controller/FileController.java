package com.interview.agent.aisunagent.controller;

import cn.hutool.core.io.FileUtil;
import com.interview.agent.aisunagent.constant.FileConstant;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.File;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * 生成文件查询接口
 *
 * GET /api/ai/files            列出 FileOperationTool 生成的所有文件
 * GET /api/ai/files/{fileName} 读取单个文件内容（纯文本）
 */
@RestController
@RequestMapping("/ai/files")
public class FileController {

    private static final String FILE_DIR = FileConstant.FILE_SAVE_DIR + "/file";

    /**
     * 列出已生成的文件名
     */
    @GetMapping
    public List<String> listFiles() {
        File dir = new File(FILE_DIR);
        if (!dir.exists() || !dir.isDirectory()) {
            return Collections.emptyList();
        }
        File[] files = dir.listFiles(File::isFile);
        if (files == null) {
            return Collections.emptyList();
        }
        List<String> names = new ArrayList<>();
        for (File f : files) {
            names.add(f.getName());
        }
        Collections.sort(names);
        return names;
    }

    /**
     * 读取单个文件内容（纯文本，UTF-8）
     */
    @GetMapping(value = "/{fileName}", produces = MediaType.TEXT_PLAIN_VALUE)
    public String readFile(@PathVariable String fileName) {
        // 防止路径穿越
        if (fileName == null || fileName.isBlank()
                || fileName.contains("/") || fileName.contains("\\") || fileName.contains("..")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "非法文件名");
        }
        File f = new File(FILE_DIR, fileName);
        if (!f.exists() || !f.isFile()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "文件不存在：" + fileName);
        }
        return FileUtil.readUtf8String(f.getPath());
    }
}
