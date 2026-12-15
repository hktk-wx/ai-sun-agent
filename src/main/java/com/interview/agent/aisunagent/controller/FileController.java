package com.interview.agent.aisunagent.controller;

import cn.hutool.core.io.FileUtil;
import com.interview.agent.aisunagent.constant.FileConstant;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;

/**
 * 生成文件查询接口
 *
 * GET /api/ai/files            列出 FileOperationTool 生成的所有文件
 * GET /api/ai/files/{fileName} 读取单个文件内容（纯文本）
 * GET /api/ai/files/pdf/{fileName}      读取 PDF 工具生成的 PDF（inline）
 * GET /api/ai/files/file/{fileName}     读取 FileOperationTool 生成的文本文件
 * GET /api/ai/files/download/{fileName} 读取 ResourceDownloadTool 下载的资源
 */
@RestController
@RequestMapping("/ai/files")
public class FileController {

    private static final String FILE_DIR = FileConstant.FILE_SAVE_DIR + "/file";
    private static final Set<String> GENERATED_DIRS = Set.of("pdf", "file", "download");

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

    /**
     * 读取工具生成的 PDF、文本或下载资源，供前端“产物”卡片直接打开/下载。
     * 文件名只允许单级文件名，目录只允许 tmp 下的 pdf / file / download。
     */
    @GetMapping("/{type}/{fileName}")
    public ResponseEntity<Resource> readGeneratedFile(
            @PathVariable String type,
            @PathVariable String fileName) {
        if (!GENERATED_DIRS.contains(type)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "不支持的文件类型：" + type);
        }
        if (fileName == null || fileName.isBlank()
                || fileName.contains("/") || fileName.contains("\\") || fileName.contains("..")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "非法文件名");
        }
        File file = new File(new File(FileConstant.FILE_SAVE_DIR, type), fileName);
        if (!file.exists() || !file.isFile()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "文件不存在：" + fileName);
        }

        MediaType mediaType = "pdf".equals(type)
                ? MediaType.APPLICATION_PDF
                : MediaTypeFactory.getMediaType(fileName).orElse(MediaType.APPLICATION_OCTET_STREAM);
        if ("file".equals(type)) {
            mediaType = new MediaType("text", "plain", StandardCharsets.UTF_8);
        }
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(fileName, StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(new FileSystemResource(file));
    }
}
