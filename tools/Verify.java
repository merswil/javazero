// Verifies exercises: compiles each Main.java in memory with the system Java compiler,
// runs it in a fresh class loader with a timeout, and writes the captured output.
//
// Usage: java tools/Verify.java <workdir>
//   <workdir>/<id>/Main.java   -> writes <workdir>/<id>/result.txt
//   result.txt first line: OK | COMPILE_ERROR | RUNTIME_ERROR | TIMEOUT, then the output or diagnostics.
import javax.tools.*;
import java.io.*;
import java.lang.reflect.Method;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

public class Verify {
    static final PrintStream REAL_OUT = System.out;
    static final PrintStream REAL_ERR = System.err;

    public static void main(String[] args) throws Exception {
        Path work = Path.of(args[0]);
        JavaCompiler javac = ToolProvider.getSystemJavaCompiler();
        List<Path> dirs;
        try (var s = Files.list(work)) {
            dirs = s.filter(Files::isDirectory).sorted().toList();
        }
        int ok = 0;
        for (Path dir : dirs) {
            String status;
            String body;
            Path src = dir.resolve("Main.java");
            Path classes = dir.resolve("classes");
            Files.createDirectories(classes);
            StringWriter diag = new StringWriter();
            boolean compiled = javac.getTask(diag, null, null,
                    List.of("--release", "21", "-encoding", "UTF-8", "-nowarn", "-Xlint:none", "-d", classes.toString()),
                    null, javac.getStandardFileManager(null, null, StandardCharsets.UTF_8)
                            .getJavaFileObjects(src.toFile())).call();
            if (!compiled) {
                status = "COMPILE_ERROR";
                body = diag.toString();
            } else {
                String[] res = run(classes, dir.resolve("stdin.txt"));
                status = res[0];
                body = res[1];
            }
            if (status.equals("OK")) ok++;
            Files.writeString(dir.resolve("result.txt"), status + "\n" + body, StandardCharsets.UTF_8);
        }
        REAL_OUT.println("verified " + dirs.size() + " programs, " + ok + " ran OK");
        System.exit(0);
    }

    static String[] run(Path classes, Path stdin) throws Exception {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        PrintStream capture = new PrintStream(buf, true, StandardCharsets.UTF_8);
        URLClassLoader loader = new URLClassLoader(new URL[]{classes.toUri().toURL()}, Verify.class.getClassLoader().getParent());
        ExecutorService ex = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r); t.setDaemon(true); return t; });
        System.setOut(capture);
        System.setErr(capture);
        InputStream oldIn = System.in;
        if (Files.exists(stdin)) System.setIn(new ByteArrayInputStream(Files.readAllBytes(stdin)));
        String status = "OK";
        try {
            Future<?> f = ex.submit(() -> {
                Thread.currentThread().setContextClassLoader(loader);
                Class<?> main = Class.forName("Main", true, loader);
                Method m = main.getMethod("main", String[].class);
                m.invoke(null, (Object) new String[0]);
                return null;
            });
            try {
                f.get(10, TimeUnit.SECONDS);
            } catch (TimeoutException te) {
                status = "TIMEOUT";
                f.cancel(true);
            } catch (ExecutionException ee) {
                Throwable c = ee.getCause();
                if (c instanceof java.lang.reflect.InvocationTargetException ite) c = ite.getCause();
                status = "RUNTIME_ERROR";
                capture.println("Exception: " + c);
            }
        } finally {
            capture.flush();
            System.setOut(REAL_OUT);
            System.setErr(REAL_ERR);
            System.setIn(oldIn);
            ex.shutdownNow();
            loader.close();
        }
        return new String[]{status, buf.toString(StandardCharsets.UTF_8)};
    }
}
